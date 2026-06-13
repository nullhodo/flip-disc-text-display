/**
 * アプリケーションのすべての状態を管理するオブジェクト
 */
let appState = {
    textString: "SPRING\nSUMMER\nAUTUMN\nWINTER",
    fontFamily: "Impact",
    isBold: false,
    gridSize: 6,
    diskScale: 1.1,
    diskShape: "square", // "circle" または "square"
    textSizeRatio: 0.3,
    scanDuration: 1500,
    randomDelay: 400,
    holdDuration: 1000,
    waitDuration: 300,
    paletteIndex: 0,
    bgColor: "#111111",
    objColor1: "#EEEEEE",
    objColor2: "#EEEEEE",
    objColor3: "#EEEEEE",
    objColor4: "#EEEEEE",
    offColorDarkness: 0.3,
    videoResolution: "1920x1080", // 動画・高解像度出力の解像度モード
    exportScale: 2,
    debugMode: false
};

let historyStack = [];
let historyIndex = -1;

/**
 * 履歴に現在の状態を保存する関数(Undo/Redo用)
 */
function saveHistoryState() {
    let stateString = JSON.stringify(appState);
    if (historyIndex < historyStack.length - 1) {
        historyStack = historyStack.slice(0, historyIndex + 1);
    }
    if (historyStack.length > 0 && historyStack[historyIndex] === stateString) {
        return;
    }
    historyStack.push(stateString);
    historyIndex++;
}

/**
 * Undo処理を行う関数
 */
function performUndo() {
    if (historyIndex > 0) {
        historyIndex--;
        restoreStateFromHistory(historyStack[historyIndex]);
    }
}

/**
 * Redo処理を行う関数
 */
function performRedo() {
    if (historyIndex < historyStack.length - 1) {
        historyIndex++;
        restoreStateFromHistory(historyStack[historyIndex]);
    }
}

/**
 * 履歴の文字列から状態を復元する関数
 */
function restoreStateFromHistory(stateString) {
    let parsedState = JSON.parse(stateString);
    for (let key in parsedState) {
        appState[key] = parsedState[key];
    }
    updateUIFromState();
    adjustCanvasSize();
}

/**
 * パレットインデックスに基づいて、背景色とオブジェクト色をstateに適用する関数
 */
function applyPaletteToState(pIndex) {
    let palette = PALETTES[pIndex];
    let colors = palette.colors;
    
    appState.paletteIndex = pIndex;
    appState.bgColor = colors[0].hex;
    
    appState.objColor1 = colors.length > 1 ? colors[1].hex : colors[0].hex;
    appState.objColor2 = colors.length > 2 ? colors[2].hex : appState.objColor1;
    appState.objColor3 = colors.length > 3 ? colors[3].hex : appState.objColor2;
    appState.objColor4 = colors.length > 4 ? colors[4].hex : appState.objColor3;
}

function selectRandomPalette() {
    let randomIndex = Math.floor(Math.random() * PALETTES.length);
    applyPaletteToState(randomIndex);
    updateUIFromState();
    saveHistoryState();
    triggerAnimation();
}

function randomizeAllParameters() {
    appState.gridSize = Math.floor(random(5, 40));
    appState.diskScale = random(0.5, 1.5);
    appState.diskShape = random() > 0.5 ? "circle" : "square";
    appState.textSizeRatio = random(0.1, 0.8);
    appState.scanDuration = Math.floor(random(500, 4000));
    appState.randomDelay = Math.floor(random(100, 2000));
    appState.holdDuration = Math.floor(random(500, 4000));
    appState.waitDuration = Math.floor(random(300, 3000));
    appState.offColorDarkness = random(0.1, 0.8);
    
    let randomIndex = Math.floor(Math.random() * PALETTES.length);
    applyPaletteToState(randomIndex);
    
    updateUIFromState();
    saveHistoryState();
    triggerAnimation();
}
