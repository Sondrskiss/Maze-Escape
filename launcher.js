document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("setupForm");
    const previewText = document.getElementById("previewText");

    // Helper to get current form settings
    function getSettings() {
        return {
            playerName: document.getElementById("playerName").value || "Guest",
            difficulty: document.getElementById("difficulty").value,
            mazeSize: document.getElementById("mazeSize").value,
            theme: document.querySelector("input[name='theme']:checked").value,
            showTrapWarning: document.getElementById("showTrapWarning").checked,
            timerEnabled: document.getElementById("timerEnabled").checked
        };
    }

    // Update Live Preview Text
    function updatePreview() {
        const s = getSettings();
        previewText.textContent = `Ready! ${s.playerName} will play a ${s.difficulty} ${s.mazeSize}x${s.mazeSize} maze in the ${s.theme} theme. Timer is ${s.timerEnabled ? 'ON' : 'OFF'}.`;
    }

    // Listen for any form changes
    form.addEventListener("change", updatePreview);
    form.addEventListener("keyup", updatePreview);

    // Save defaults
    document.getElementById("saveSettingsBtn").addEventListener("click", () => {
        localStorage.setItem("mazeLauncherDefaults", JSON.stringify(getSettings()));
        alert("Settings saved!");
    });

    // Load defaults
    document.getElementById("loadSettingsBtn").addEventListener("click", () => {
        const saved = JSON.parse(localStorage.getItem("mazeLauncherDefaults"));
        if (saved) {
            document.getElementById("playerName").value = saved.playerName;
            document.getElementById("difficulty").value = saved.difficulty;
            document.getElementById("mazeSize").value = saved.mazeSize;
            document.querySelector(`input[name='theme'][value='${saved.theme}']`).checked = true;
            document.getElementById("showTrapWarning").checked = saved.showTrapWarning;
            document.getElementById("timerEnabled").checked = saved.timerEnabled;
            updatePreview();
        } else {
            alert("No saved settings found.");
        }
    });

    // Reset Defaults
    document.getElementById("resetSettingsBtn").addEventListener("click", () => {
        form.reset();
        updatePreview();
    });

    // Open Game Window
    document.getElementById("openGameBtn").addEventListener("click", () => {
        localStorage.setItem("mazeGameSettings", JSON.stringify(getSettings()));
        window.location.href = "game.html";
    });

    updatePreview(); // Initial Run
});