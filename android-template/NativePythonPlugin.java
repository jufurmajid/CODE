package com.jufurmajid.code;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.chaquo.python.PyObject;
import com.chaquo.python.Python;
import com.chaquo.python.android.AndroidPlatform;
import org.json.JSONObject;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "NativePython")
public class NativePythonPlugin extends Plugin {
    private final ExecutorService executor = Executors.newSingleThreadExecutor();

    @PluginMethod
    public void run(PluginCall call) {
        final String code = call.getString("code", "");
        final int timeoutMs = call.getInt("timeoutMs", 8000);
        if (code.trim().isEmpty()) {
            JSObject result = new JSObject();
            result.put("ok", false);
            result.put("output", "");
            result.put("error", "اكتب كود Python أولاً.");
            result.put("timedOut", false);
            call.resolve(result);
            return;
        }

        executor.execute(() -> {
            try {
                if (!Python.isStarted()) {
                    Python.start(new AndroidPlatform(getContext()));
                }
                PyObject runner = Python.getInstance().getModule("code_runner");
                PyObject raw = runner.callAttr("run_code_json", code, timeoutMs);
                JSONObject parsed = new JSONObject(raw.toString());
                JSObject result = new JSObject();
                result.put("ok", parsed.optBoolean("ok", false));
                result.put("output", parsed.optString("output", ""));
                result.put("error", parsed.optString("error", ""));
                result.put("timedOut", parsed.optBoolean("timedOut", false));
                call.resolve(result);
            } catch (Exception error) {
                call.reject("فشل تشغيل Python المدمج: " + error.getMessage(), error);
            }
        });
    }

    @Override
    protected void handleOnDestroy() {
        executor.shutdownNow();
        super.handleOnDestroy();
    }
}
