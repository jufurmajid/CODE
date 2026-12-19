"""Local CPython challenge runner for CODE Android."""
import contextlib
import io
import json
import sys
import time
import traceback


class ExecutionLimitExceeded(Exception):
    pass


class LimitedOutput(io.StringIO):
    LIMIT = 50000

    def write(self, text):
        remaining = self.LIMIT - self.tell()
        if remaining <= 0:
            return len(text)
        super().write(text[:remaining])
        return len(text)


def run_code_json(source, timeout_ms=8000):
    if not isinstance(source, str):
        source = str(source)
    if len(source) > 20000:
        return json.dumps({"ok": False, "output": "", "error": "الكود طويل جداً. الحد الأقصى 20 ألف حرف.", "timedOut": False}, ensure_ascii=False)

    timeout_ms = max(1000, min(int(timeout_ms), 15000))
    deadline = time.monotonic() + timeout_ms / 1000.0
    line_budget = [0]
    stdout = LimitedOutput()
    stderr = LimitedOutput()
    namespace = {"__name__": "__main__"}
    previous_trace = sys.gettrace()

    def execution_guard(frame, event, arg):
        if event == "line":
            line_budget[0] += 1
            if line_budget[0] > 500000 or time.monotonic() > deadline:
                raise ExecutionLimitExceeded("انتهى الوقت المسموح أو تجاوز الكود حد العمليات.")
        return execution_guard

    ok = False
    error = ""
    timed_out = False
    try:
        compiled = compile(source, "<CODE editor>", "exec")
        with contextlib.redirect_stdout(stdout), contextlib.redirect_stderr(stderr):
            sys.settrace(execution_guard)
            exec(compiled, namespace, namespace)
        ok = True
    except ExecutionLimitExceeded as exc:
        sys.settrace(None)
        timed_out = True
        error = str(exc)
    except BaseException:
        sys.settrace(None)
        error = traceback.format_exc(limit=12)
    finally:
        sys.settrace(previous_trace)

    output = stdout.getvalue()
    error_output = stderr.getvalue()
    if output.endswith("\\n"):
        output = output[:-1]
    if error_output:
        output = output + ("\n" if output else "") + error_output
    return json.dumps({"ok": ok, "output": output[:50000], "error": error, "timedOut": timed_out}, ensure_ascii=False)
