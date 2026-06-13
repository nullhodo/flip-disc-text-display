let uiElementsMap = {}; 

function buildUI() {
    let panel = document.createElement('div');
    panel.id = 'ui-panel';
    document.body.appendChild(panel);

    document.getElementById('toggle-ui-btn').onclick = () => {
        panel.style.opacity = panel.style.opacity === '0' ? '1' : '0';
        panel.style.pointerEvents = panel.style.pointerEvents === 'none' ? 'auto' : 'none';
        panel.style.transform = panel.style.opacity === '0' ? 'scale(0.95)' : 'scale(1)';
    };

    function createGroup(title) {
        let groupDiv = document.createElement('div');
        groupDiv.className = 'ui-group';
        let titleDiv = document.createElement('div');
        titleDiv.className = 'ui-group-title';
        titleDiv.innerText = title;
        groupDiv.appendChild(titleDiv);
        panel.appendChild(groupDiv);
        return groupDiv;
    }

    function addControl(parentGroup, label, stateKey, type, options = {}) {
        let row = document.createElement('div');
        row.className = 'ui-row';
        
        let labelDiv = document.createElement('div');
        labelDiv.className = 'ui-label';
        labelDiv.innerText = label;
        if (stateComments[stateKey]) {
            labelDiv.title = stateComments[stateKey];
        }
        row.appendChild(labelDiv);

        let controlDiv = document.createElement('div');
        controlDiv.className = 'ui-control';

        let inputElement;

        const onChangeHandler = (e) => {
            let el = inputElement.inputField || inputElement;
            let val;
            if (type === 'number' || type === 'range') {
                val = Number(el.value);
            } else if (type === 'checkbox') {
                val = el.checked;
            } else {
                val = el.value;
            }

            if (appState[stateKey] === val) return;
            appState[stateKey] = val;
            
            if (stateKey === 'paletteIndex') {
                applyPaletteToState(appState.paletteIndex);
                updateUIFromState(); 
            }
            
            saveHistoryState();

            if (stateKey === 'videoResolution') {
                adjustCanvasSize();
            } else {
                triggerAnimation();
            }
        };

        let tooltipUpdateFn = null;

        if (type === 'select') {
            inputElement = document.createElement('select');
            options.choices.forEach(choice => {
                let opt = document.createElement('option');
                opt.value = choice.value;
                opt.innerText = choice.label;
                inputElement.appendChild(opt);
            });
            inputElement.value = appState[stateKey];
            inputElement.addEventListener('change', onChangeHandler);
            if (stateComments[stateKey]) inputElement.title = stateComments[stateKey];

        } else if (type === 'textarea') {
            let container = document.createElement('div');
            container.className = 'textarea-container';
            
            let lineNumbers = document.createElement('div');
            lineNumbers.className = 'line-numbers';
            
            let textarea = document.createElement('textarea');
            textarea.value = appState[stateKey];
            textarea.wrap = 'off';
            
            const updateLineNumbers = () => {
                const lines = textarea.value.split('\n').length;
                lineNumbers.innerHTML = Array(lines).fill(0).map((_, i) => i + 1).join('<br>');
            };
            
            textarea.addEventListener('input', () => {
                updateLineNumbers();
            });
            textarea.addEventListener('change', onChangeHandler);
            textarea.addEventListener('scroll', () => {
                lineNumbers.scrollTop = textarea.scrollTop;
            });
            
            updateLineNumbers();
            
            container.appendChild(lineNumbers);
            container.appendChild(textarea);
            
            if (stateComments[stateKey]) container.title = stateComments[stateKey];
            
            inputElement = container;
            inputElement.inputField = textarea;

        } else if (type === 'range') {
            let rangeContainer = document.createElement('div');
            rangeContainer.className = 'range-container';

            let rangeInput = document.createElement('input');
            rangeInput.type = 'range';
            rangeInput.min = options.min;
            rangeInput.max = options.max;
            rangeInput.step = options.step || 1;
            rangeInput.value = appState[stateKey];
            
            let tooltip = document.createElement('div');
            tooltip.className = 'range-value-tooltip';
            tooltip.innerText = rangeInput.value;
            
            rangeInput.addEventListener('input', () => {
                tooltip.innerText = rangeInput.value;
            });
            rangeInput.addEventListener('change', onChangeHandler);
            if (stateComments[stateKey]) rangeContainer.title = stateComments[stateKey];

            rangeContainer.appendChild(rangeInput);
            rangeContainer.appendChild(tooltip);
            inputElement = rangeContainer; 
            
            inputElement.inputField = rangeInput;
            tooltipUpdateFn = (val) => tooltip.innerText = val;

        } else if (type === 'color') {
            inputElement = document.createElement('input');
            inputElement.type = 'color';
            inputElement.value = appState[stateKey];
            inputElement.addEventListener('change', onChangeHandler);
            if (stateComments[stateKey]) inputElement.title = stateComments[stateKey];

        } else if (type === 'checkbox') {
            inputElement = document.createElement('input');
            inputElement.type = 'checkbox';
            inputElement.checked = appState[stateKey];
            inputElement.addEventListener('change', onChangeHandler);
            if (stateComments[stateKey]) inputElement.title = stateComments[stateKey];

        } else {
            inputElement = document.createElement('input');
            inputElement.type = type;
            inputElement.value = appState[stateKey];
            inputElement.addEventListener('change', onChangeHandler);
            if (stateComments[stateKey]) inputElement.title = stateComments[stateKey];
        }

        controlDiv.appendChild(inputElement);
        row.appendChild(controlDiv);
        parentGroup.appendChild(row);

        uiElementsMap[stateKey] = {
            element: inputElement,
            updateTooltip: tooltipUpdateFn
        };
    }

    function addButton(parentGroup, label, onClickCallback, title = "") {
        let btn = document.createElement('button');
        btn.innerText = label;
        if (title) btn.title = title;
        btn.onclick = onClickCallback;
        parentGroup.appendChild(btn);
        return btn;
    }

    // Text & Timing
    let groupText = createGroup('Text & Timing');
    addControl(groupText, 'Display Text', 'textString', 'textarea');
    addControl(groupText, 'Font Family', 'fontFamily', 'select', {
        choices: [
            {value: 'sans-serif', label: 'Sans-serif'},
            {value: 'serif', label: 'Serif'},
            {value: 'monospace', label: 'Monospace'},
            {value: 'Impact', label: 'Impact'},
            {value: '"Arial Black"', label: 'Arial Black'},
            {value: '"Courier New"', label: 'Courier New'}
        ]
    });
    addControl(groupText, 'Bold', 'isBold', 'checkbox');
    addControl(groupText, 'Text Size', 'textSizeRatio', 'range', {min: 0.1, max: 1.5, step: 0.05});
    addControl(groupText, 'Scan Duration', 'scanDuration', 'range', {min: 100, max: 5000, step: 100});
    addControl(groupText, 'Random Delay', 'randomDelay', 'range', {min: 0, max: 3000, step: 50});
    addControl(groupText, 'Hold Duration', 'holdDuration', 'range', {min: 0, max: 5000, step: 100});
    addControl(groupText, 'Wait Duration', 'waitDuration', 'range', {min: 0, max: 5000, step: 100});
    addButton(groupText, '▶ Replay Animation', triggerAnimation, 'アニメーションを最初から再生する');

    // Layout & Shape
    let groupLayout = createGroup('Layout & Shape');
    addControl(groupLayout, 'Grid Size', 'gridSize', 'range', {min: 1, max: 20, step: 1});
    addControl(groupLayout, 'Disk Scale', 'diskScale', 'range', {min: 0.1, max: 1.5, step: 0.05});
    addControl(groupLayout, 'Disk Shape', 'diskShape', 'select', {
        choices: [
            {value: 'circle', label: 'Circle'},
            {value: 'square', label: 'Square'}
        ]
    });

    // Color & Palette
    let groupColor = createGroup('Color & Palette');
    
    let paletteChoices = PALETTES.map((p, i) => ({ value: i, label: p.title }));
    addControl(groupColor, 'Color Palette', 'paletteIndex', 'select', { choices: paletteChoices });
    
    let previewDiv = document.createElement('div');
    previewDiv.className = 'palette-preview';
    previewDiv.id = 'palette-preview-container';
    previewDiv.title = '現在のパレットの色構成';
    groupColor.appendChild(previewDiv);
    
    addButton(groupColor, '🎲 Random Palette', selectRandomPalette, 'ランダムなパレットを適用する');

    addControl(groupColor, 'Background Color', 'bgColor', 'color');
    addControl(groupColor, 'Object Color 1', 'objColor1', 'color');
    addControl(groupColor, 'Object Color 2', 'objColor2', 'color');
    addControl(groupColor, 'Object Color 3', 'objColor3', 'color');
    addControl(groupColor, 'Object Color 4', 'objColor4', 'color');
    addControl(groupColor, 'OFF Darkness', 'offColorDarkness', 'range', {min: 0, max: 1, step: 0.05});

    // Export & Recording
    let groupExport = createGroup('Export & Recording');
    addControl(groupExport, 'Video Resolution', 'videoResolution', 'select', {
        choices: [
            {value: 'window', label: 'Window Size (Responsive)'},
            {value: '1920x1080', label: '1920 x 1080 (16:9 Landscape)'},
            {value: '1080x1920', label: '1080 x 1920 (9:16 Portrait)'},
            {value: '1080x1080', label: '1080 x 1080 (1:1 Square)'},
            {value: '1280x720', label: '1280 x 720 (16:9 Landscape)'},
            {value: '720x1280', label: '720 x 1280 (9:16 Portrait)'}
        ]
    });
    addControl(groupExport, 'Export Scale', 'exportScale', 'range', {min: 1, max: 5, step: 0.5});
    addButton(groupExport, '📸 Export High-Res Image', exportHighResImage, '現在の状態を高解像度の画像とJSONCとして保存する');
    
    // 録画ボタン群
    let btnRecOffline = document.createElement('button');
    btnRecOffline.innerText = '🎬 REC 1 Loop (High Quality Export)';
    btnRecOffline.title = '1フレームずつ正確に計算し、カクつきのない高品質な動画を出力する';
    btnRecOffline.onclick = () => startOfflineRender();
    btnRecOffline.style.backgroundColor = '#d35400';
    groupExport.appendChild(btnRecOffline);

    let btnRow = document.createElement('div');
    btnRow.className = 'button-row';
    
    let btnRecStart = document.createElement('button');
    btnRecStart.innerText = '🔴 REC Free [R]';
    btnRecStart.title = '手動でリアルタイム録画を開始する';
    btnRecStart.onclick = () => startRealtimeRecording();
    btnRecStart.style.backgroundColor = '#8B0000';
    
    let btnRecStop = document.createElement('button');
    btnRecStop.innerText = '⏹ STOP [S]';
    btnRecStop.title = 'フリー録画を停止し保存する';
    btnRecStop.onclick = stopRecording;
    
    btnRow.appendChild(btnRecStart);
    btnRow.appendChild(btnRecStop);
    groupExport.appendChild(btnRow);

    // System
    let groupSystem = createGroup('System');
    addControl(groupSystem, 'Debug Mode', 'debugMode', 'checkbox');
    addButton(groupSystem, '🎲 Randomize All', randomizeAllParameters, 'すべてのパラメータをランダムにする');
    
    let undoRow = document.createElement('div');
    undoRow.className = 'button-row';
    let btnUndo = document.createElement('button');
    btnUndo.innerText = '↶ Undo';
    btnUndo.onclick = performUndo;
    let btnRedo = document.createElement('button');
    btnRedo.innerText = '↷ Redo';
    btnRedo.onclick = performRedo;
    undoRow.appendChild(btnUndo);
    undoRow.appendChild(btnRedo);
    groupSystem.appendChild(undoRow);

    // JSONCファイル読み込み
    let fileInputRow = document.createElement('div');
    fileInputRow.className = 'ui-row';
    fileInputRow.style.marginTop = '10px';
    let fileInputLabel = document.createElement('div');
    fileInputLabel.className = 'ui-label';
    fileInputLabel.innerText = 'Load JSONC:';
    
    let fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = '.jsonc,.json';
    fileInput.style.flex = '1.5';
    fileInput.style.fontSize = '10px';
    fileInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            loadJSONCFile(e.target.files[0]);
        }
    });
    
    fileInputRow.appendChild(fileInputLabel);
    fileInputRow.appendChild(fileInput);
    groupSystem.appendChild(fileInputRow);

    updateUIFromState();
}

function updateUIFromState() {
    for (let key in uiElementsMap) {
        let item = uiElementsMap[key];
        let el = item.element.inputField || item.element; 

        if (el.type === 'checkbox') {
            el.checked = appState[key];
        } else {
            el.value = appState[key];
        }
        
        if (item.updateTooltip) {
            item.updateTooltip(appState[key]);
        }
    }
    
    let previewContainer = document.getElementById('palette-preview-container');
    if (previewContainer) {
        previewContainer.innerHTML = '';
        let currentPalette = PALETTES[appState.paletteIndex];
        currentPalette.colors.forEach(colData => {
            let colorDiv = document.createElement('div');
            colorDiv.className = 'palette-color';
            colorDiv.style.backgroundColor = colData.hex;
            previewContainer.appendChild(colorDiv);
        });
        previewContainer.title = `パレット: ${currentPalette.title}\n${currentPalette.comment}`;
    }
}
