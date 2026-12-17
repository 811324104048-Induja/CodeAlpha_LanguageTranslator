
const sourceLanguage = document.getElementById("sourceLanguage");
const targetLanguage = document.getElementById("targetLanguage");

const inputText = document.getElementById("inputText");
const outputText = document.getElementById("outputText");

const translateButton = document.getElementById("translateButton");
const swapButton = document.getElementById("swapButton");
const clearButton = document.getElementById("clearButton");
const copyButton = document.getElementById("copyButton");

const charCount = document.getElementById("charCount");
const outputStatus = document.getElementById("outputStatus");
const message = document.getElementById("message");

let languages = [];


// DISPLAY MESSAGE

function showMessage(text, type = "error") {
    message.textContent = text;
    message.className = "message";

    if (type === "success") {
        message.classList.add("success");
    }
}


// FETCH AVAILABLE LANGUAGES

async function loadLanguages() {

    try {

        showMessage("Loading available languages...", "success");

        const response = await fetch("/api/languages");

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to load languages.");
        }

        languages = data.languages;

        if (!Array.isArray(languages) || languages.length === 0) {
            throw new Error("No languages are currently available.");
        }

        // Source language dropdown

        sourceLanguage.innerHTML = "";

        const autoOption = document.createElement("option");

        autoOption.value = "auto";
        autoOption.textContent = "Detect Language";

        sourceLanguage.appendChild(autoOption);


        languages.forEach(language => {

            const option = document.createElement("option");

            option.value = language.code;
            option.textContent = language.name;

            sourceLanguage.appendChild(option);

        });


        // Select default source language

        sourceLanguage.value = languages.some(
            language => language.code === "en"
        ) ? "en" : "auto";


        // Load target languages

        updateTargetLanguages();

        // Default target language

        if (languages.some(language => language.code === "hi")) {
            targetLanguage.value = "hi";
        }

        showMessage("Languages loaded successfully!", "success");

    }

    catch (error) {

        showMessage(error.message);

        sourceLanguage.innerHTML =
            '<option value="auto">Detect Language</option>';

        targetLanguage.innerHTML =
            '<option value="">Unavailable</option>';

    }

}


// UPDATE TARGET LANGUAGES

function updateTargetLanguages() {

    const selectedSource = sourceLanguage.value;

    let availableTargets;

    if (selectedSource === "auto") {

        availableTargets = languages;

    } else {

        const selectedLanguage = languages.find(
            language => language.code === selectedSource
        );

        const targetCodes = selectedLanguage
            ? selectedLanguage.targets
            : [];

        availableTargets = languages.filter(
            language => targetCodes.includes(language.code)
        );

    }


    const previousTarget = targetLanguage.value;

    targetLanguage.innerHTML = "";


    availableTargets.forEach(language => {

        const option = document.createElement("option");

        option.value = language.code;
        option.textContent = language.name;

        targetLanguage.appendChild(option);

    });


    // Preserve the target selection if still valid

    if (availableTargets.some(
        language => language.code === previousTarget
    )) {

        targetLanguage.value = previousTarget;

    } else {

        const preferred = availableTargets.find(
            language => language.code === "hi"
        ) || availableTargets[0];

        if (preferred) {
            targetLanguage.value = preferred.code;
        }

    }


    if (availableTargets.length === 0) {
        showMessage("No target languages available for this selection.");
    }

}


// TRANSLATE TEXT

async function translateText() {

    const text = inputText.value.trim();

    const source = sourceLanguage.value;
    const target = targetLanguage.value;


    if (!text) {

        showMessage("Please enter some text first.");

        inputText.focus();

        return;

    }


    if (!target) {

        showMessage("Please select a target language.");

        return;

    }


    if (source === target) {

        showMessage("Please choose two different languages.");

        return;

    }


    translateButton.disabled = true;

    translateButton.innerHTML =
        '<i class="fa-solid fa-spinner fa-spin"></i> Translating...';

    outputText.textContent = "Translating your text...";

    outputStatus.textContent = "Please wait";

    showMessage("");


    try {

        const response = await fetch("/api/translate", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({

                text: text,
                source: source,
                target: target

            })

        });


        const data = await response.json();


        if (!response.ok || !data.success) {

            throw new Error(
                data.message || "Translation failed."
            );

        }


        outputText.textContent = data.translatedText;

        outputStatus.textContent = "Translation completed";

        showMessage("Your text has been translated successfully!", "success");

    }


    catch (error) {

        outputText.textContent = "Translation could not be completed.";

        outputStatus.textContent = "Translation failed";

        showMessage(error.message);

    }


    finally {

        translateButton.disabled = false;

        translateButton.innerHTML =
            '<i class="fa-solid fa-wand-magic-sparkles"></i>' +
            '<span>Translate Now</span>' +
            '<i class="fa-solid fa-arrow-right"></i>';

    }

}


// SWAP LANGUAGES

swapButton.addEventListener("click", () => {

    const source = sourceLanguage.value;

    const target = targetLanguage.value;

    if (source === "auto") {

        showMessage("Choose a source language before swapping.");

        return;

    }


    sourceLanguage.value = target;

    updateTargetLanguages();

    targetLanguage.value = source;


    // Swap the text panels

    const translated = outputText.textContent;

    if (
        translated &&
        translated !== "Your translation will appear here..." &&
        translated !== "Translation could not be completed."
    ) {

        inputText.value = translated;

        outputText.textContent = "Your translation will appear here...";

        outputStatus.textContent = "Ready to translate";

        updateCharacterCount();

    }

    showMessage("Languages swapped successfully!", "success");

});


// SOURCE LANGUAGE CHANGE

sourceLanguage.addEventListener("change", () => {

    updateTargetLanguages();

    outputText.textContent = "Your translation will appear here...";

    outputStatus.textContent = "Ready to translate";

    showMessage("");

});


// TRANSLATE BUTTON

translateButton.addEventListener("click", translateText);


// CHARACTER COUNT

function updateCharacterCount() {

    charCount.textContent = `${inputText.value.length} / 5000`;

}

inputText.addEventListener("input", updateCharacterCount);


// CLEAR BUTTON

clearButton.addEventListener("click", () => {

    inputText.value = "";

    outputText.textContent = "Your translation will appear here...";

    outputStatus.textContent = "Ready to translate";

    updateCharacterCount();

    showMessage("");

    inputText.focus();

});


// COPY BUTTON

copyButton.addEventListener("click", async () => {

    const text = outputText.textContent;

    if (
        !text ||
        text === "Your translation will appear here..." ||
        text === "Translation could not be completed." ||
        text === "Translating your text..."
    ) {

        showMessage("There is no translated text to copy.");

        return;

    }


    try {

        await navigator.clipboard.writeText(text);

        showMessage("Translation copied successfully!", "success");

    }

    catch (error) {

        showMessage("Unable to copy text. Check browser permissions.");

    }

});


// EXAMPLE SENTENCES

document.querySelectorAll(".example-btn").forEach(button => {

    button.addEventListener("click", () => {

        inputText.value = button.dataset.text;

        updateCharacterCount();

        showMessage("");

        inputText.focus();

    });

});


// CTRL + ENTER TO TRANSLATE

inputText.addEventListener("keydown", event => {

    if (event.ctrlKey && event.key === "Enter") {

        translateText();

    }

});


// INITIALIZE APPLICATION

loadLanguages();
