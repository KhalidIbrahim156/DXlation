package com.dxlation.reader;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.mlkit.common.model.DownloadConditions;
import com.google.mlkit.common.model.RemoteModelManager;
import com.google.mlkit.nl.translate.TranslateLanguage;
import com.google.mlkit.nl.translate.TranslateRemoteModel;
import com.google.mlkit.nl.translate.Translation;
import com.google.mlkit.nl.translate.Translator;
import com.google.mlkit.nl.translate.TranslatorOptions;

@CapacitorPlugin(name = "NativeTranslation")
public class NativeTranslationPlugin extends Plugin {
    private final TranslateRemoteModel arabic = new TranslateRemoteModel.Builder(TranslateLanguage.ARABIC).build();
    private Translator translator;
    private synchronized Translator client() {
        if (translator == null) {
            translator = Translation.getClient(new TranslatorOptions.Builder()
                .setSourceLanguage(TranslateLanguage.ENGLISH).setTargetLanguage(TranslateLanguage.ARABIC).build());
        }
        return translator;
    }
    @PluginMethod public void status(PluginCall call) {
        RemoteModelManager.getInstance().getDownloadedModels(TranslateRemoteModel.class)
            .addOnSuccessListener(models -> {
                JSObject result = new JSObject();
                result.put("ready", models.contains(arabic));
                call.resolve(result);
            }).addOnFailureListener(error -> call.reject("Could not check the translation model."));
    }
    @PluginMethod public void download(PluginCall call) {
        client().downloadModelIfNeeded(new DownloadConditions.Builder().build())
            .addOnSuccessListener(unused -> call.resolve())
            .addOnFailureListener(error -> call.reject("Could not download the translation model.", error));
    }
    @PluginMethod public void remove(PluginCall call) {
        RemoteModelManager.getInstance().deleteDownloadedModel(arabic)
            .addOnSuccessListener(unused -> call.resolve())
            .addOnFailureListener(error -> call.reject("Could not remove the translation model.", error));
    }
    @PluginMethod public void translate(PluginCall call) {
        JSArray texts = call.getArray("texts");
        if (texts == null || texts.length() > 8) { call.reject("Expected up to 8 sentences."); return; }
        translateNext(call, texts, new JSArray(), 0);
    }
    private void translateNext(PluginCall call, JSArray texts, JSArray results, int index) {
        if (index >= texts.length()) {
            JSObject result = new JSObject(); result.put("texts", results); call.resolve(result); return;
        }
        String text = texts.optString(index, "");
        if (text.isEmpty()) { results.put(""); translateNext(call, texts, results, index + 1); return; }
        client().translate(text).addOnSuccessListener(value -> {
            results.put(value); translateNext(call, texts, results, index + 1);
        }).addOnFailureListener(error -> call.reject("Translation failed. Download the Arabic model in Settings first.", error));
    }
    @Override protected synchronized void handleOnDestroy() {
        if (translator != null) { translator.close(); translator = null; }
        super.handleOnDestroy();
    }
}
