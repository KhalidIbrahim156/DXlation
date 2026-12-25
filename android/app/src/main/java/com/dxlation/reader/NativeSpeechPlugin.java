package com.dxlation.reader;

import android.Manifest;
import android.content.Intent;
import android.os.Bundle;
import android.speech.RecognizerIntent;
import android.speech.RecognitionListener;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.Locale;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@CapacitorPlugin(name = "NativeSpeech", permissions = {
    @Permission(alias = "microphone", strings = { Manifest.permission.RECORD_AUDIO })
})
public class NativeSpeechPlugin extends Plugin {
    private TextToSpeech speech;
    private volatile boolean ready = false;
    private final ConcurrentHashMap<String, PluginCall> pending = new ConcurrentHashMap<>();
    private SpeechRecognizer recognizer;
    private PluginCall recognitionCall;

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
        if (!SpeechRecognizer.isRecognitionAvailable(getContext())) {
            call.reject("Speech recognition is unavailable on this device.");
            return;
        }
        requestPermissionForAlias("microphone", call, "microphonePermissionCallback");
    }

    @PermissionCallback
    private void microphonePermissionCallback(PluginCall call) {
        if (getPermissionState("microphone") != PermissionState.GRANTED) {
            call.reject("Microphone access is needed for speaking practice.");
            return;
        }
        startRecognition(call);
    }

    private void startRecognition(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (recognitionCall != null) {
                recognitionCall.reject("Speech recognition was replaced.");
                recognitionCall = null;
            }
            if (recognizer != null) {
                recognizer.cancel();
                recognizer.destroy();
            }
            recognitionCall = call;
            recognizer = SpeechRecognizer.createSpeechRecognizer(getContext());
            recognizer.setRecognitionListener(new RecognitionListener() {
                @Override public void onReadyForSpeech(Bundle params) {}
                @Override public void onBeginningOfSpeech() {}
                @Override public void onRmsChanged(float rmsdB) {}
                @Override public void onBufferReceived(byte[] buffer) {}
                @Override public void onEndOfSpeech() {}
                @Override public void onPartialResults(Bundle partialResults) {}
                @Override public void onEvent(int eventType, Bundle params) {}
                @Override public void onError(int error) {
                    finishRecognition(null, "Speech recognition failed (" + error + ").");
                }
                @Override public void onResults(Bundle results) {
                    java.util.ArrayList<String> matches = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                    if (matches == null || matches.isEmpty()) finishRecognition(null, "No speech was recognized.");
                    else finishRecognition(matches.get(0), null);
                }
            });
            Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "en-US");
            intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
            intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
            recognizer.startListening(intent);
        });
    }

    private void finishRecognition(String text, String error) {
        PluginCall call = recognitionCall;
        recognitionCall = null;
        if (recognizer != null) {
            recognizer.destroy();
            recognizer = null;
        }
        if (call == null) return;
        if (error != null) { call.reject(error); return; }
        JSObject response = new JSObject();
        response.put("text", text);
        call.resolve(response);
    }

    @Override
    protected void handleOnDestroy() {
        cancelPending();
        if (recognitionCall != null) { recognitionCall.reject("Speech recognition stopped."); recognitionCall = null; }
        if (recognizer != null) { recognizer.cancel(); recognizer.destroy(); recognizer = null; }
        if (speech != null) { speech.stop(); speech.shutdown(); speech = null; }
        ready = false;
        super.handleOnDestroy();
    }
}
