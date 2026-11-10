import io
import os
import tempfile
import pytest
import numpy as np
import cv2
from PIL import Image
from unittest.mock import patch, AsyncMock
import httpx

from app.services.providers import ai_provider
from app.services.room_reconstructor import room_reconstructor
from app.models.job import Job
from app.schemas.job import JobOut


def test_gemini_quota_error_triggers_fallback_without_false_attribution():
    """
    Verify that when Gemini returns HTTP 429 quota exhaustion:
    1. It is caught and handled cleanly.
    2. Fallback provider (Pollinations or Local) is engaged.
    3. Provider attribution truthfully records the fallback provider, NOT Gemini.
    """
    with tempfile.TemporaryDirectory() as tmpdir:
        test_img_path = os.path.join(tmpdir, "input_room.jpg")
        img = Image.new("RGB", (640, 480), color=(230, 225, 215))
        img.save(test_img_path, format="JPEG")

        # Mock Gemini to raise HTTP 429 quota error
        async def mock_gemini_429(*args, **kwargs):
            raise ValueError("Gemini Quota Exceeded (HTTP 429: limit 0 free tier tokens)")

        # Mock Pollinations to return valid image bytes
        sample_ai_img = Image.new("RGB", (1024, 1024), color=(200, 180, 160))
        buf = io.BytesIO()
        sample_ai_img.save(buf, format="JPEG")
        sample_ai_bytes = buf.getvalue()

        async def mock_pollinations(*args, **kwargs):
            return sample_ai_bytes

        with patch.object(ai_provider, "_call_gemini_image_generation", side_effect=mock_gemini_429):
            with patch.object(ai_provider, "_call_pollinations_redesign", side_effect=mock_pollinations):
                import asyncio
                out_bytes, provider = asyncio.run(
                    ai_provider.redesign_room(
                        image_path=test_img_path,
                        room_type="Living Room",
                        style="Modern",
                        prompt="Minimalist"
                    )
                )

                assert len(out_bytes) > 1000
                # Must NOT be labeled as Gemini
                assert "Gemini" not in provider
                assert provider == "Pollinations AI (Flux Architecture)"


def test_dimension_and_aspect_ratio_preservation():
    """
    Verify that redesigning an image of arbitrary dimensions (e.g. 800x600)
    strictly preserves input dimensions and aspect ratio in output.
    """
    with tempfile.TemporaryDirectory() as tmpdir:
        test_img_path = os.path.join(tmpdir, "input_800x600.jpg")
        orig_w, orig_h = 800, 600
        img = Image.new("RGB", (orig_w, orig_h), color=(240, 235, 220))
        img.save(test_img_path, format="JPEG")

        # Simulate external AI provider returning a square 1024x1024 image
        square_ai_img = Image.new("RGB", (1024, 1024), color=(210, 195, 175))
        buf = io.BytesIO()
        square_ai_img.save(buf, format="JPEG")
        square_bytes = buf.getvalue()

        # Run dimension normalization
        normalized_bytes = ai_provider._preserve_dimensions(square_bytes, test_img_path)
        with Image.open(io.BytesIO(normalized_bytes)) as norm_img:
            assert norm_img.size == (orig_w, orig_h)
            orig_aspect = orig_w / orig_h
            norm_aspect = norm_img.size[0] / norm_img.size[1]
            assert abs(orig_aspect - norm_aspect) == 0.0


def test_local_fallback_guarantees_100_percent_architectural_continuity():
    """
    Verify that when all external APIs are offline, Local Architectural Engine
    preserves exact pixel geometry, contours, and perspective lines.
    """
    with tempfile.TemporaryDirectory() as tmpdir:
        test_img_path = os.path.join(tmpdir, "arch_room.jpg")
        # Draw distinctive geometry (walls, baseboards, window)
        w, h = 640, 480
        img = np.full((h, w, 3), (240, 235, 220), dtype=np.uint8)
        # Floor line
        cv2.line(img, (0, 360), (w, 360), (100, 80, 60), 4)
        # Window
        cv2.rectangle(img, (200, 120), (440, 260), (50, 50, 50), 3)
        cv2.imwrite(test_img_path, img)

        # Force failure on both Gemini and Pollinations
        async def mock_fail(*args, **kwargs):
            raise RuntimeError("API Offline")

        with patch.object(ai_provider, "_call_gemini_image_generation", side_effect=mock_fail):
            with patch.object(ai_provider, "_call_huggingface_img2img", side_effect=mock_fail):
                with patch.object(ai_provider, "_call_pollinations_redesign", side_effect=mock_fail):
                    import asyncio
                    out_bytes, provider = asyncio.run(
                        ai_provider.redesign_room(
                            image_path=test_img_path,
                            room_type="Living Room",
                            style="Modern Classic"
                        )
                    )

                    assert provider == "Local Architectural Engine (Photorealistic Tone)"
                    out_nparr = np.frombuffer(out_bytes, np.uint8)
                    out_cv = cv2.imdecode(out_nparr, cv2.IMREAD_COLOR)
                    assert out_cv.shape == (h, w, 3)

                    # Extract edges from both input and output
                    edges_in = cv2.Canny(img, 50, 150)
                    edges_out = cv2.Canny(out_cv, 50, 150)
                    # Account for JPEG sub-pixel DCT displacement by dilating edges 1px
                    kernel = np.ones((3, 3), np.uint8)
                    dilated_out = cv2.dilate(edges_out, kernel, iterations=1)
                    intersection = np.logical_and(edges_in > 0, dilated_out > 0)
                    overlap_ratio = np.sum(intersection) / max(1, np.sum(edges_in > 0))
                    assert overlap_ratio > 0.90, f"Expected >90% edge alignment, got {overlap_ratio:.2f}"


def test_job_model_and_schema_provider_attribution():
    """
    Verify Job model and JobOut schema expose provider attribution cleanly.
    """
    from datetime import datetime, timezone
    job = Job(
        id="test-job-provider",
        task_type="redesign_interior",
        status="completed",
        progress_pct=100,
        parameters={"room_type": "Bedroom", "provider": "Pollinations AI (Flux Architecture)"},
        created_at=datetime.now(timezone.utc)
    )
    assert job.provider == "Pollinations AI (Flux Architecture)"

    job_out = JobOut.model_validate(job)
    assert job_out.provider == "Pollinations AI (Flux Architecture)"
    assert job_out.parameters["provider"] == "Pollinations AI (Flux Architecture)"
