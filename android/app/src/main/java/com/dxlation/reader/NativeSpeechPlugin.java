package com.dxlation.reader;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.os.Bundle;
import android.speech.RecognizerIntent;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.Locale;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@CapacitorPlugin(name = "NativeSpeech")
public class NativeSpeechPlugin extends Plugin {
    private TextToSpeech speech;
    private volatile boolean ready = false;
    private final ConcurrentHashMap<String, PluginCall> pending = new ConcurrentHashMap<>();

    @Override
    public void load() {
        speech = new TextToSpeech(getContext(), status -> {
            if (status != TextToSpeech.SUCCESS || speech == null) return;
            speech.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                @Override public void onStart(String id) {}
                @Override public void onDone(String id) {
                    PluginCall call = pending.remove(id);
                    if (call != null) call.resolve();
                }
                @Override public void onError(String id) {
                    PluginCall call = pending.remove(id);
                    if (call != null) call.reject("Audio playback failed.");
                }
            });
            ready = speech.setLanguage(Locale.US) >= TextToSpeech.LANG_AVAILABLE;
        });
    }

    private void cancelPending() {
        pending.forEach((id, call) -> {
            if (pending.remove(id, call)) call.reject("Playback stopped.");
        });
    }

    @PluginMethod
    public void speak(PluginCall call) {
        String text = call.getString("text", "");
        if (text == null || text.trim().isEmpty()) { call.reject("No text to read."); return; }
        getActivity().runOnUiThread(() -> {
            if (!ready || speech == null) { call.reject("English text to speech is unavailable on this device."); return; }
            cancelPending();
            speech.stop();
            speech.setSpeechRate(call.getFloat("rate", 1.0f));
            speech.setPitch(call.getFloat("pitch", 1.0f));
            Bundle options = new Bundle();
            options.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, call.getFloat("volume", 1.0f));
            String id = UUID.randomUUID().toString();
            pending.put(id, call);
            if (speech.speak(text, TextToSpeech.QUEUE_FLUSH, options, id) == TextToSpeech.ERROR) {
                pending.remove(id);
                call.reject("Audio playback failed.");
            }
        });
    }

    @PluginMethod
    public void stop(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            cancelPending();
            if (speech != null) speech.stop();
            call.resolve();
        });
    }

    @PluginMethod
    public void recognize(PluginCall call) {
        Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "en-US");
        intent.putExtra(RecognizerIntent.EXTRA_PROMPT, "Read the English text aloud");
        try { startActivityForResult(call, intent, "recognitionResult"); }
        catch (ActivityNotFoundException ex) { call.reject("Speech recognition is unavailable on this device."); }
    }

    @ActivityCallback
    private void recognitionResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null) {
            call.reject("Speech recognition was cancelled."); return;
        }
        ArrayList<String> matches = result.getData().getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
        if (matches == null || matches.isEmpty()) { call.reject("No speech was recognized."); return; }
        JSObject response = new JSObject();
        response.put("text", matches.get(0));
        call.resolve(response);
    }

    @Override
    protected void handleOnDestroy() {
        cancelPending();
        if (speech != null) { speech.stop(); speech.shutdown(); speech = null; }
        ready = false;
        super.handleOnDestroy();
    }
}
