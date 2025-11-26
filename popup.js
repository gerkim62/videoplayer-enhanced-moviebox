const config = {
  enableMute: true,
  enableFullscreen: true,
  enableNext: true,
  enablePrev: true,
  enableRestart: true,
  enableGoToEpisode: true,
  unmuteOnPrevNext: false,
};

const settings = Object.keys(config);

// Load all settings
settings.forEach((setting) => {
  const checkbox = document.getElementById(setting);
  chrome.storage.local.get([setting], function (result) {
    checkbox.checked = result[setting] !== false; // default true
  });
});

// Save settings on change
settings.forEach((setting) => {
  const checkbox = document.getElementById(setting);
  checkbox.addEventListener("change", function () {
    const update = {};
    update[setting] = checkbox.checked;
    chrome.storage.local.set(update);
  });
});
