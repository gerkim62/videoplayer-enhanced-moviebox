// Enhanced MovieBox keyboard controls
console.log("MovieBox Enhanced content script loaded");

document.addEventListener("keydown", function (event) {
  // Prevent conflicts with input fields
  const isInput =
    event.target.tagName === "INPUT" || event.target.tagName === "TEXTAREA";
  if (isInput || event.key.toLowerCase() !== "c" || event.ctrlKey || event.shiftKey) return;

  const isUsing = isUsingArtplayer();

  if (isUsing) showToast("Video player enhanced will work on this page.");
  else showToast("Video player enhancement not available on this page.");
});

if (!isUsingArtplayer()) {
  console.log("Artplayer not detected, aborting script.");
  throw new Error("Artplayer not detected");
}

function goNext() {
  const seasonEls = Array.from(document.querySelectorAll(".pc-se"));
  const episodeEls = Array.from(document.querySelectorAll(".pc-ep"));

  if (seasonEls.length === 0 || episodeEls.length === 0) return;

  // Find active season
  const activeSeasonIndex = seasonEls.findIndex((se) =>
    se.classList.contains("pc-se-active")
  );

  // Find active episode
  const activeEpisodeIndex = episodeEls.findIndex((ep) =>
    ep.classList.contains("pc-ep-active")
  );

  // CASE 1: Next episode exists in this season
  const nextEpisodeIndex = activeEpisodeIndex + 1;
  if (episodeEls[nextEpisodeIndex]) {
    episodeEls[nextEpisodeIndex].click();
    checkAndUnmute();
    return;
  }

  // CASE 2: No more episodes → go to next season
  const nextSeasonIndex = activeSeasonIndex + 1;
  if (!seasonEls[nextSeasonIndex]) {
    console.log("No more seasons.");
    showToast("No more seasons");
    return;
  }

  // Click next season
  seasonEls[nextSeasonIndex].click();

  // Wait briefly for episodes to load, then click the first episode
  setTimeout(() => {
    const firstEpisode = document.querySelector(".pc-ep");
    if (firstEpisode) firstEpisode.click();
    checkAndUnmute();
  }, 300);
}

function goPrev() {
  const seasonEls = Array.from(document.querySelectorAll(".pc-se"));
  const episodeEls = Array.from(document.querySelectorAll(".pc-ep"));

  if (seasonEls.length === 0 || episodeEls.length === 0) return;

  // Active season
  const activeSeasonIndex = seasonEls.findIndex((se) =>
    se.classList.contains("pc-se-active")
  );

  // Active episode
  const activeEpisodeIndex = episodeEls.findIndex((ep) =>
    ep.classList.contains("pc-ep-active")
  );

  // CASE 1: Previous episode exists in this season
  const prevEpisodeIndex = activeEpisodeIndex - 1;
  if (prevEpisodeIndex >= 0) {
    episodeEls[prevEpisodeIndex].click();
    checkAndUnmute();
    return;
  }

  // CASE 2: No previous episode → go to previous season
  const prevSeasonIndex = activeSeasonIndex - 1;
  if (prevSeasonIndex < 0) {
    console.log("No earlier seasons.");
    showToast("No earlier seasons");
    return;
  }

  // Click previous season
  seasonEls[prevSeasonIndex].click();

  // Wait for episodes to load, then click the last episode
  setTimeout(() => {
    const newEpisodeEls = Array.from(document.querySelectorAll(".pc-ep"));
    const lastEpisode = newEpisodeEls[newEpisodeEls.length - 1];
    if (lastEpisode) lastEpisode.click();
    checkAndUnmute();
  }, 300);
}

function isMuted() {
  return new Promise((resolve) => {
    let attempts = 0;
    const maxAttempts = 5;
    const check = () => {
      attempts++;
      const mutedIcon = document.querySelector(".art-icon-volumeClose");
      const volumeIcon = document.querySelector(".art-icon-volume");

      if (mutedIcon && mutedIcon.offsetParent !== null) {
        resolve(true);
        return;
      }

      if (volumeIcon && volumeIcon.offsetParent !== null) {
        resolve(false);
        return;
      }

      if (attempts < maxAttempts) {
        setTimeout(check, 700);
      } else {
        console.warn("Could not detect volume state after 5 attempts.");
        resolve(null);
      }
    };
    check();
  });
}

function toggleMute() {
  console.log("toggleMute called");
  // Muted icon (when sound is OFF)
  const mutedIcon = document.querySelector(".art-icon-volumeClose");

  // Normal volume icon (when sound is ON)
  const volumeIcon = document.querySelector(".art-icon-volume");

  // If muted icon is visible → unmute
  if (mutedIcon && mutedIcon.offsetParent !== null) {
    mutedIcon.click();
    return;
  }

  // If volume icon is visible → mute
  if (volumeIcon && volumeIcon.offsetParent !== null) {
    volumeIcon.click();
    return;
  }

  console.warn("Volume controls not found.");
  showToast("Volume controls not found");
}

function isFullscreen() {
  // Browser-level fullscreen check
  if (document.fullscreenElement) return true;

  // ArtPlayer internal UI check
  const exitBtn = document.querySelector(".art-icon-fullscreen-off");
  if (exitBtn && exitBtn.offsetParent !== null) return true;

  return false;
}

function toggleFullscreen() {
  const enterBtn = document.querySelector(".art-icon-fullscreenOn");
  const exitBtn = document.querySelector(".art-icon-fullscreenOff");

  // If exit button is visible → exit fullscreen
  if (exitBtn && exitBtn.offsetParent !== null) {
    exitBtn.click();
    return;
  }

  // If enter button is visible → enter fullscreen
  if (enterBtn && enterBtn.offsetParent !== null) {
    enterBtn.click();
    return;
  }

  console.warn("Fullscreen controls not found.");
  showToast("Fullscreen controls not found");
}

function restartVideo() {
  const video = document.querySelector("video.art-video");
  if (video) {
    video.currentTime = 0;
    console.log("Video restarted");
    showToast("Video restarted");
  } else {
    console.warn("Video element not found");
    showToast("Video not found");
  }
}

function goTo(episodeNumber) {
  const target = normalizeEpisode(episodeNumber);

  const episodes = Array.from(document.querySelectorAll(".pc-ep"));

  if (episodes.length === 0) {
    console.warn("No episodes found.");
    showToast("No episodes found");
    return;
  }

  const ep = episodes.find((el) => {
    const span = el.querySelector("span");
    return span && span.textContent.trim() === target;
  });

  if (!ep) {
    console.warn("Episode " + target + " not found.");
    showToast("Episode " + target + " not found");
    return;
  }

  ep.click();
  showToast("Going to episode " + target);
  checkAndUnmute();
}

function normalizeEpisode(num) {
  if (num < 10) return "0" + num; // 01–09
  return String(num); // 10, 11, 99, 112, etc.
}

// Add toast notification function
function showToast(message, duration = 3000) {
  // Create toast element
  const toast = document.createElement("div");
  toast.textContent = message;
  toast.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: linear-gradient(135deg, rgba(102, 126, 234, 0.95) 0%, rgba(118, 75, 162, 0.95) 100%);
    color: white;
    padding: 12px 20px;
    border-radius: 8px;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    font-size: 14px;
    font-weight: 500;
    z-index: 10000;
    opacity: 0;
    transform: translateY(-10px);
    transition: all 0.3s cubic-bezier(0.68, -0.55, 0.265, 1.55);
    box-shadow: 0 8px 24px rgba(102, 126, 234, 0.4), 0 4px 8px rgba(0, 0, 0, 0.2);
    backdrop-filter: blur(10px);
    border: 1px solid rgba(255, 255, 255, 0.2);
    max-width: 300px;
    word-wrap: break-word;
    pointer-events: none;
  `;

  // Append to body
  document.body.appendChild(toast);

  // Fade in with slide down animation
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      toast.style.opacity = "1";
      toast.style.transform = "translateY(0)";
    });
  });

  // Fade out and remove
  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateY(-10px)";
    setTimeout(() => {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    }, 300);
  }, duration);
}

// Add keyboard shortcuts
let config = {
  enableMute: true,
  enableFullscreen: true,
  enableNext: true,
  enablePrev: true,
  enableRestart: true,
  enableGoToEpisode: true,
  unmuteOnPrevNext: false,
};

function loadSettings() {
  chrome.storage.local.get(Object.keys(config), function (result) {
    Object.keys(config).forEach((key) => {
      config[key] = result[key] !== false; // default true except unmuteOnPrevNext
    });
    config.unmuteOnPrevNext = result.unmuteOnPrevNext || false;
    console.log("Settings loaded:", config);
  });
}

async function checkAndUnmute() {
  setTimeout(async () => {
    // Ensure setting is loaded
    if (!config.unmuteOnPrevNext) {
      console.log("Setting not loaded yet, loading now...");
      await new Promise((resolve) => {
        chrome.storage.local.get(["unmuteOnPrevNext"], function (result) {
          config.unmuteOnPrevNext = result.unmuteOnPrevNext || false;
          console.log(
            "Setting loaded in checkAndUnmute:",
            config.unmuteOnPrevNext
          );
          resolve();
        });
      });
    }
    console.log("Checking unmute: setting enabled =", config.unmuteOnPrevNext);
    const muted = await isMuted();
    console.log("Mute state detected:", muted);
    if (config.unmuteOnPrevNext && muted === true) {
      console.log("Unmuting after episode change");
      toggleMute();
    } else if (muted === null) {
      console.log("Could not detect mute state, skipping unmute");
    }
  }, 1000);
}

loadSettings();

// Listen for storage changes to update config immediately
chrome.storage.onChanged.addListener(function (changes, namespace) {
  if (namespace === "local") {
    Object.keys(changes).forEach((key) => {
      if (key in config) {
        config[key] = changes[key].newValue;
        console.log(`Setting ${key} updated to:`, config[key]);
      }
    });
  }
});

let episodeBuffer = "";
let episodeTimeout;

document.addEventListener("keydown", function (event) {
  // Ignore if typing in an input field
  const isInput =
    event.target.tagName === "INPUT" || event.target.tagName === "TEXTAREA";

  // Handle episode number input
  if (
    config.enableGoToEpisode &&
    !isInput &&
    event.key >= "0" &&
    event.key <= "9"
  ) {
    episodeBuffer += event.key;
    clearTimeout(episodeTimeout);
    episodeTimeout = setTimeout(() => {
      if (episodeBuffer) {
        const num = parseInt(episodeBuffer);
        if (num > 0) {
          console.log("Going to episode", num);
          goTo(num);
        }
        episodeBuffer = "";
      }
    }, 350);
    return;
  }

  if (isInput) return;

  switch (event.key.toLowerCase()) {
    case "m":
      if (config.enableMute) toggleMute();
      break;
    case "f":
      if (config.enableFullscreen) toggleFullscreen();
      break;
    case "n":
      if (config.enableNext) goNext();
      break;
    case "p":
      if (config.enablePrev) goPrev();
      break;
    case "r":
      if (config.enableRestart) restartVideo();
      break;
  }
});

function isUsingArtplayer() {
  const domPresent = !!document.querySelector(".artplayer-app");
  const constructorPresent = typeof window.Artplayer === "function";
  return domPresent || constructorPresent;
}