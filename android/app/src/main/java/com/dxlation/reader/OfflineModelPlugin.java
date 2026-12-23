package com.dxlation.reader;

import android.net.Uri;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

@CapacitorPlugin(name = "OfflineModel")
public class OfflineModelPlugin extends Plugin {
    private static final String[] FILES = {
        "config.json", "generation_config.json", "tokenizer.json", "tokenizer_config.json",
        "special_tokens_map.json", "vocab.json", "source.spm", "target.spm",
        "onnx/encoder_model_quantized.onnx", "onnx/decoder_model_merged_quantized.onnx"
    };
    private static final String BASE = "https://huggingface.co/Xenova/opus-mt-en-ar/resolve/main/";
    private volatile boolean downloading = false;
    private File root() { return new File(getContext().getFilesDir(), "opus-en-ar"); }
    private boolean ready() {
        for (String name : FILES) {
            File file = new File(root(), name);
            if (!file.isFile() || file.length() == 0) return false;
        }
        return true;
    }
    @PluginMethod public void status(PluginCall call) {
        JSObject result = new JSObject();
        result.put("ready", ready());
        result.put("downloading", downloading);
        result.put("root", Uri.fromFile(getContext().getFilesDir()).toString() + "/");
        call.resolve(result);
    }
    @PluginMethod public synchronized void download(PluginCall call) {
        if (downloading) { call.reject("Download already in progress."); return; }
        downloading = true;
        new Thread(() -> {
            try {
                for (int i = 0; i < FILES.length; i++) {
                    String name = FILES[i];
                    File target = new File(root(), name);
                    if (target.isFile() && target.length() > 0) { progress(i + 1, 0); continue; }
                    File parent = target.getParentFile();
                    if (!parent.isDirectory() && !parent.mkdirs()) throw new Exception("Cannot create model directory.");
                    File part = new File(target.getPath() + ".part");
                    HttpURLConnection connection = (HttpURLConnection) new URL(BASE + name + "?download=true").openConnection();
                    connection.setConnectTimeout(30000);
                    connection.setReadTimeout(60000);
                    try {
                        int code = connection.getResponseCode();
                        if (code != 200) throw new Exception("Model download failed (HTTP " + code + ").");
                        long total = connection.getContentLengthLong();
                        long count = 0, lastUpdate = 0;
                        try (InputStream input = connection.getInputStream(); FileOutputStream output = new FileOutputStream(part)) {
                            byte[] buffer = new byte[65536];
                            int n;
                            while ((n = input.read(buffer)) != -1) {
                                output.write(buffer, 0, n); count += n;
                                long now = System.currentTimeMillis();
                                if (now - lastUpdate > 250) { progress(i, total > 0 ? (double) count / total : 0); lastUpdate = now; }
                            }
                        }
                        if (count == 0 || (total > 0 && count != total)) throw new Exception("Incomplete download.");
                        if (!part.renameTo(target)) throw new Exception("Could not save model file.");
                    } finally { connection.disconnect(); }
                    progress(i + 1, 0);
                }
                downloading = false;
                call.resolve();
            } catch (Exception ex) {
                downloading = false;
                call.reject(ex.getMessage() == null ? "Model download failed." : ex.getMessage());
            }
        }).start();
    }
    private void progress(int completed, double fraction) {
        JSObject data = new JSObject();
        data.put("progress", (completed + fraction) / FILES.length);
        notifyListeners("progress", data);
    }
    private void deleteTree(File file) {
        File[] children = file.listFiles();
        if (children != null) for (File child : children) deleteTree(child);
        if (file.exists() && !file.delete()) throw new IllegalStateException("Could not remove model file.");
    }
    @PluginMethod public synchronized void remove(PluginCall call) {
        if (downloading) { call.reject("Wait for the download to finish."); return; }
        try { deleteTree(root()); call.resolve(); }
        catch (Exception ex) { call.reject("Could not remove the model."); }
    }
}
