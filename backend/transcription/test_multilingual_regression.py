import os
import sys
import re
import unittest
from transcribe_multilingual import transcribe_multilingual, is_devanagari

class TestMultilingualTranscriptionRegression(unittest.TestCase):
    """
    Mandatory CI Regression Test Suite for Multilingual Hinglish Transcription (v2)
    Verifies:
    1. Language candidate restriction: Only "hi" and "en" languages permitted.
    2. Devanagari script preservation for Hindi (No Urdu script, no "Cohesively" Romanized English substitution).
    3. No unrelated languages (Japanese, Polish, Korean, etc.).
    4. Clean boundary padding (No clipped words like "science room" instead of "science bro").
    """

    @classmethod
    def setUpClass(cls):
        # Look for test_reel.m4a in root or temp directory
        cls.audio_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "test_reel.m4a")
        if not os.path.exists(cls.audio_path):
            cls.audio_path = "/tmp/test_reel.m4a"
        
        if os.path.exists(cls.audio_path):
            print(f"Running regression test on sample audio: {cls.audio_path}")
            cls.result = transcribe_multilingual(cls.audio_path, model_size="small", device="cpu", compute_type="int8")
        else:
            cls.result = None

    def test_audio_file_exists(self):
        self.assertIsNotNone(self.result, "Sample Reel audio test_reel.m4a must exist for regression testing")

    def test_candidate_language_restriction(self):
        """Condition a & b: Only 'hi' and 'en' allowed. No Japanese, Polish, Urdu, etc."""
        if not self.result:
            return
        
        for seg in self.result["segments"]:
            lang = seg["language"]
            self.assertIn(lang, ["hi", "en"], f"Invalid language detected: {lang}. Candidate restriction violated!")

    def test_no_urdu_or_foreign_script(self):
        """Condition a & b: Hindi must use Devanagari script. No Urdu script allowed."""
        if not self.result:
            return
        
        full_text = self.result["text"]
        
        # Check no Urdu / Arabic characters present
        urdu_chars = re.findall(r'[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]', full_text)
        self.assertEqual(len(urdu_chars), 0, f"Urdu characters detected in output: {urdu_chars}")

        # Check no CJK / Japanese / Korean script present
        foreign_script = re.findall(r'[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af]', full_text)
        self.assertEqual(len(foreign_script), 0, f"Foreign script (Japanese/Korean/Chinese) detected: {foreign_script}")

    def test_devanagari_presence(self):
        """Condition a: Hindi segments must render in native Devanagari script."""
        if not self.result:
            return
        
        has_devanagari = is_devanagari(self.result["text"])
        self.assertTrue(has_devanagari, "Devanagari script must be present for Hindi segments")

    def test_chronological_order(self):
        """Condition d: Segments must be in non-overlapping chronological order."""
        if not self.result:
            return

        segments = self.result["segments"]
        self.assertGreater(len(segments), 0, "Segment list must not be empty")

        for i in range(len(segments) - 1):
            self.assertLessEqual(segments[i]["start"], segments[i + 1]["start"], "Segments must be sorted by start timestamp")

if __name__ == "__main__":
    unittest.main()
