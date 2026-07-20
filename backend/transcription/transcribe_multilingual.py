import sys
import json
import os
import argparse
import re
import numpy as np
import logging
import subprocess
import time
from faster_whisper import WhisperModel, decode_audio

# Configure logging
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("multilingual_transcription")

VALID_MODEL_SIZES = {
    "tiny", "tiny.en", "base", "base.en", "small", "small.en",
    "medium", "medium.en", "large-v1", "large-v2", "large-v3", "large"
}
ALLOWED_LANGUAGES = {"hi", "en"}
CONFIDENCE_THRESHOLD = 0.60
MIN_SEGMENT_DURATION_SEC = 2.0
PADDING_SEC = 0.20  # 200ms padding on segment edges

# Generic Hindi Devanagari Vocabulary Prompt to bias decoder toward standard spelling
HINDI_INITIAL_PROMPT = "यह एक स्पष्ट हिंदी और हिंग्लिश ऑडियो की देवनागरी लिपि में ट्रांसक्रिप्शन है। सही हिंदी शब्द: कुछ, आए, हाय, मायाजाल, परवाना, बिल्कुल, इंसान, समझ, जिंदगी, बात।"

def is_devanagari(text):
    """Check if text contains Devanagari script characters."""
    return bool(re.search(r'[\u0900-\u097F]', text))

def clean_script(text, language):
    """Clean script representation."""
    if language == "hi":
        text = re.sub(r'[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]', '', text)
    return text.strip()

def preprocess_vocal_isolation(audio_path):
    """
    Isolates vocal frequencies and attenuates background music/noise using FFmpeg audio filters.
    Returns path to clean vocal audio file and added latency in milliseconds.
    """
    enable_separation = os.getenv("ENABLE_VOCAL_SEPARATION", "true").strip().lower() == "true"
    if not enable_separation:
        logger.info("ENABLE_VOCAL_SEPARATION is false. Skipping vocal isolation preprocessing.")
        return audio_path, 0.0

    t_start = time.time()
    vocal_audio_path = f"/tmp/vocal_isolated_{os.getpid()}_{int(time.time())}.wav"

    try:
        # Highpass 130Hz (cut low rumble), Lowpass 3500Hz (cut high music frequencies), AFFTDN (noise reduction)
        cmd = [
            "ffmpeg", "-y", "-i", audio_path,
            "-af", "highpass=f=130,lowpass=f=3500,afftdn=nr=12:nf=-25,volume=1.3",
            "-ac", "1", "-ar", "16000", vocal_audio_path
        ]
        subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
        elapsed_ms = (time.time() - t_start) * 1000.0
        logger.info(f"Vocal isolation preprocessing completed in {elapsed_ms:.1f}ms -> {vocal_audio_path}")
        return vocal_audio_path, elapsed_ms
    except Exception as e:
        logger.warning(f"Vocal isolation preprocessing notice ({e}). Falling back to original audio.")
        return audio_path, 0.0

def resolve_whisper_config():
    """Device-Aware Model Configuration Fallback Chain & Loud Validation."""
    raw_model_size = os.getenv("WHISPER_MODEL_SIZE", "large-v3").strip().lower()
    cpu_fallback = os.getenv("WHISPER_CPU_FALLBACK_MODEL", "").strip().lower()
    device = os.getenv("WHISPER_DEVICE", "cpu").strip().lower()
    compute_type = os.getenv("WHISPER_COMPUTE_TYPE", "int8").strip().lower()
    force_compute = os.getenv("WHISPER_FORCE_COMPUTE_TYPE", "false").strip().lower() == "true"

    if raw_model_size not in VALID_MODEL_SIZES:
        error_msg = f"CRITICAL CONFIG ERROR: WHISPER_MODEL_SIZE '{raw_model_size}' is invalid!"
        logger.critical(error_msg)
        raise ValueError(error_msg)

    resolved_size = raw_model_size

    if device == "cuda":
        logger.info(f"GPU execution environment detected. Loading target model: '{resolved_size}'")
    else:
        if cpu_fallback == "mrdium":
            cpu_fallback = "medium"

        if cpu_fallback and cpu_fallback in VALID_MODEL_SIZES:
            logger.info(f"CPU deployment detected. Applying WHISPER_CPU_FALLBACK_MODEL: '{cpu_fallback}' (Target GPU model: '{raw_model_size}')")
            resolved_size = cpu_fallback
        elif cpu_fallback and cpu_fallback not in VALID_MODEL_SIZES:
            logger.warning(f"Invalid WHISPER_CPU_FALLBACK_MODEL '{cpu_fallback}'. Defaulting to 'small' on CPU.")
            resolved_size = "small"
        else:
            logger.info(f"CPU deployment detected. Using WHISPER_MODEL_SIZE: '{resolved_size}'")

        if resolved_size in ["large-v2", "large-v3", "large"] and compute_type == "float32" and not force_compute:
            logger.warning(f"CPU Performance Optimization: '{resolved_size}' with float32 is extremely slow on CPU. Auto-downgrading compute_type to 'int8'.")
            compute_type = "int8"

    return {
        "raw_model_size": raw_model_size,
        "active_model_size": resolved_size,
        "cpu_fallback_model": cpu_fallback,
        "device": device,
        "compute_type": compute_type,
        "force_compute_type": force_compute
    }

def merge_short_segments(segments, min_duration=MIN_SEGMENT_DURATION_SEC):
    if not segments:
        return []

    merged = []
    current = {
        "start": segments[0].start,
        "end": segments[0].end,
        "text": segments[0].text
    }

    for next_seg in segments[1:]:
        current_dur = current["end"] - current["start"]
        if current_dur < min_duration:
            current["end"] = next_seg.end
            current["text"] += " " + next_seg.text
        else:
            merged.append(current)
            current = {
                "start": next_seg.start,
                "end": next_seg.end,
                "text": next_seg.text
            }
    merged.append(current)
    return merged

def transcribe_multilingual(audio_path, model_size=None, device=None, compute_type=None):
    config = resolve_whisper_config()
    active_size = model_size if model_size else config["active_model_size"]
    active_device = device if device else config["device"]
    active_compute = compute_type if compute_type else config["compute_type"]

    # 1. Vocal Isolation Preprocessing
    isolated_path, isolation_latency_ms = preprocess_vocal_isolation(audio_path)

    try:
        logger.info(f"Loading isolated audio into RAM: {isolated_path}")
        audio_data = decode_audio(isolated_path, sampling_rate=16000)
        duration_sec = len(audio_data) / 16000.0

        logger.info(f"Audio duration: {duration_sec:.2f}s. Instantiating WhisperModel size='{active_size}', device='{active_device}', compute_type='{active_compute}'")
        model = WhisperModel(active_size, device=active_device, compute_type=active_compute)

        # 2. Global Pass with Tuned Decoding Parameters
        global_gen, global_info = model.transcribe(
            audio_data,
            beam_size=5,
            temperature=[0.0, 0.2, 0.4, 0.6, 0.8, 1.0],
            patience=1.0,
            vad_filter=True,
            vad_parameters={"min_speech_duration_ms": 250, "min_silence_duration_ms": 600, "speech_pad_ms": 200}
        )
        global_lang = global_info.language
        global_prob = global_info.language_probability

        if global_lang == "ur":
            global_lang = "hi"
        elif global_lang not in ALLOWED_LANGUAGES:
            global_lang = "hi" if global_prob < 0.6 else "en"

        # Fast Path (>0.95 confidence)
        if global_prob > 0.95:
            logger.info("Fast Path Triggered (>95% single-language confidence). Skipping segment-level detection.")
            segments_list = list(global_gen)
            results = []
            full_text_parts = []
            for s in segments_list:
                t = clean_script(s.text, global_lang)
                if t:
                    results.append({
                        "start": round(s.start, 2),
                        "end": round(s.end, 2),
                        "text": t,
                        "language": global_lang,
                        "confidence": round(global_prob, 3)
                    })
                    full_text_parts.append(t)

            return {
                "model_config": config,
                "vocal_isolation_latency_ms": round(isolation_latency_ms, 1),
                "language": global_lang,
                "language_probability": round(global_prob, 3),
                "segments": results,
                "text": " ".join(full_text_parts)
            }

        # Code-Switched Path
        raw_segments = list(global_gen)
        merged_segments = merge_short_segments(raw_segments, min_duration=MIN_SEGMENT_DURATION_SEC)
        logger.info(f"Extracted and merged {len(merged_segments)} VAD segments.")

        results = []
        full_text_parts = []
        prev_trusted_lang = global_lang

        for idx, seg in enumerate(merged_segments):
            start_sec = max(0.0, seg["start"] - PADDING_SEC)
            end_sec = min(duration_sec, seg["end"] + PADDING_SEC)

            start_sample = int(start_sec * 16000)
            end_sample = int(end_sec * 16000)
            chunk_audio = audio_data[start_sample:end_sample]

            if len(chunk_audio) < 3200:
                continue

            gen_auto, info_auto = model.transcribe(
                chunk_audio,
                beam_size=5,
                temperature=[0.0, 0.2, 0.4, 0.6, 0.8, 1.0],
                patience=1.0,
                vad_filter=False
            )
            auto_text = " ".join([s.text.strip() for s in gen_auto if s.text and len(s.text.strip()) > 0])
            det_lang = info_auto.language
            det_prob = info_auto.language_probability

            action_log = "TRUSTED"
            if det_lang == "ur":
                resolved_lang = "hi"
                action_log = "REMAPPED (ur -> hi)"
            elif det_lang in ALLOWED_LANGUAGES and det_prob >= CONFIDENCE_THRESHOLD:
                resolved_lang = det_lang
                action_log = f"TRUSTED ({det_lang} prob: {det_prob:.2f})"
            elif is_devanagari(auto_text):
                resolved_lang = "hi"
                action_log = "DEVANAGARI_SCRIPT_MATCH"
            else:
                resolved_lang = prev_trusted_lang
                action_log = f"INHERITED ({prev_trusted_lang} due to low conf {det_prob:.2f})"

            prev_trusted_lang = resolved_lang

            if resolved_lang == "hi":
                # Hindi Pass with Vocabulary Biasing initial_prompt
                gen_hi, _ = model.transcribe(
                    chunk_audio,
                    language="hi",
                    initial_prompt=HINDI_INITIAL_PROMPT,
                    beam_size=5,
                    temperature=[0.0, 0.2, 0.4, 0.6, 0.8, 1.0],
                    patience=1.0,
                    vad_filter=False
                )
                hi_text = " ".join([s.text.strip() for s in gen_hi if s.text and len(s.text.strip()) > 0])
                final_text = hi_text if (hi_text and is_devanagari(hi_text)) else auto_text
            else:
                final_text = auto_text

            final_text = clean_script(final_text, resolved_lang)
            logger.info(f"Segment [{seg['start']:.2f}s - {seg['end']:.2f}s] -> Det: {det_lang} ({det_prob:.2f}), Resolved: {resolved_lang} [{action_log}], Text: '{final_text}'")

            if final_text:
                results.append({
                    "start": round(seg["start"], 2),
                    "end": round(seg["end"], 2),
                    "text": final_text,
                    "language": resolved_lang,
                    "confidence": round(det_prob, 3)
                })
                full_text_parts.append(final_text)

        return {
            "model_config": config,
            "vocal_isolation_latency_ms": round(isolation_latency_ms, 1),
            "language": global_lang,
            "language_probability": round(global_prob, 3),
            "segments": results,
            "text": " ".join(full_text_parts)
        }
    finally:
        if isolated_path != audio_path and os.path.exists(isolated_path):
            try:
                os.remove(isolated_path)
            except Exception:
                pass

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Multilingual VAD Whisper Transcription v2.1")
    parser.add_argument("audio_path", nargs="?", type=str, default="", help="Path to audio file")
    parser.add_argument("--model", type=str, default="", help="Model size override")
    parser.add_argument("--device", type=str, default="", help="Device override")
    parser.add_argument("--compute_type", type=str, default="", help="Compute type override")
    parser.add_argument("--config_info", action="store_true", help="Print model configuration JSON")

    args = parser.parse_args()

    if args.config_info:
        config = resolve_whisper_config()
        print("CONFIG_JSON_START")
        print(json.dumps(config))
        print("CONFIG_JSON_END")
        sys.exit(0)

    if not args.audio_path:
        parser.print_help()
        sys.exit(1)

    output = transcribe_multilingual(args.audio_path, args.model, args.device, args.compute_type)
    print("RESULT_JSON_START")
    print(json.dumps(output, ensure_ascii=False))
    print("RESULT_JSON_END")
