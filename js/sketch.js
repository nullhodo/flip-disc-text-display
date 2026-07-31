let textGraphics;
let bgGraphics; // 背景(OFFディスク)を一度だけ描画して保持するバッファ
let diskObjects = []; // テキストを構成する(ONになる)ディスクのみを保持
let currentLineIndex = 0;
let currentCycleCount = 0;

// アニメーションの時間管理用変数(millis()への依存をなくす)
let currentAppTime = 0;
let animationStartTime = 0;

/**
 * P5.js 初期セットアップ
 */
function setup() {
	const cvs = createCanvas(windowWidth, windowHeight);
	cvs.parent("canvas-container");

	currentAppTime = 0;

	buildUI();
	// paletteIndexが0固定にならないよう、appStateの初期値に基づいてパレットを適用
	applyPaletteToState(appState.paletteIndex);
	saveHistoryState(); // 初期状態を保存

	// adjustCanvasSize内で初期のバッファ生成と triggerAnimation() が呼ばれる
	adjustCanvasSize();
}

/**
 * P5.js メイン描画ループ
 */
function draw() {
	// オフラインレンダリング中は通常のdrawループによる時間進行を停止し、renderNextFrameOffline内で時間を進める
	if (!isOfflineRendering) {
		if (isRecording) {
			// 録画中は処理落ちによる動画のカクつきを防ぐため、強制的に60fps(約16.6ms)のペースで時間を進める
			currentAppTime += 1000 / 60;
		} else {
			// 通常時は実際の経過時間を加算
			currentAppTime += deltaTime;
		}

		drawCore();

		if (appState.debugMode) {
			drawDebugInfo();
		}

		if (isRecording) {
			updateRealtimeRecordingIndicator();
		}
	}
}

/**
 * 実際の描画ロジック(通常描画とオフラインレンダリングで共有)
 */
function drawCore() {
	background(appState.bgColor);

	if (width > 0 && height > 0) {
		// アニメーションのサイクル(周回)を計算し、複数行テキストを切り替える
		const phase1MaxTime = appState.scanDuration + appState.randomDelay;
		const cycleDuration =
			phase1MaxTime * 2 + appState.holdDuration + appState.waitDuration;
		const MathFloor = Math.floor;
		const elapsedMillis = currentAppTime - animationStartTime;
		const newCycleCount = MathFloor(elapsedMillis / cycleDuration);

		const lines = appState.textString.split("\n");
		if (lines.length > 1 && newCycleCount > currentCycleCount) {
			currentCycleCount = newCycleCount;
			currentLineIndex = (currentLineIndex + 1) % lines.length;
			generateDisks(); // 次の行で再生成
		}

		// キャッシュされた背景(OFFディスク)を描画
		if (bgGraphics && bgGraphics.width > 0 && bgGraphics.height > 0) {
			image(bgGraphics, 0, 0);
		}
		// ONになっているディスクのみを描画
		drawDisks(this, 1);
	}
}

/**
 * ウィンドウリサイズ時の処理
 */
function windowResized() {
	if (isRecording || isOfflineRendering) return; // 録画中のリサイズはエンコードエラーの原因になるためブロック
	adjustCanvasSize();
}

/**
 * 解像度設定に従ってキャンバスサイズと表示スケールを調整する関数
 */
function adjustCanvasSize() {
	if (isRecording || isOfflineRendering) {
		console.warn("録画・レンダリング中は解像度・サイズを変更できない。");
		return;
	}

	let targetW, targetH;

	if (appState.videoResolution === "window") {
		// エンコーダエラー回避のため、ウィンドウサイズベースでも解像度を強制的に偶数にする
		targetW = Math.max(2, Math.floor(windowWidth / 2) * 2);
		targetH = Math.max(2, Math.floor(windowHeight / 2) * 2);
	} else {
		const parts = appState.videoResolution.split("x");
		targetW = parseInt(parts[0], 10);
		targetH = parseInt(parts[1], 10);
	}

	// キャンバスの内部解像度を適用
	resizeCanvas(targetW, targetH);

	// CSSでの表示サイズ調整(画面にフィットさせる)
	const canvasElement = document.querySelector("canvas");
	if (canvasElement) {
		if (appState.videoResolution === "window") {
			canvasElement.style.width = windowWidth + "px";
			canvasElement.style.height = windowHeight + "px";
			canvasElement.style.transform = "none";
			canvasElement.style.transformOrigin = "top left";
		} else {
			// アスペクト比を維持しつつウィンドウ内に収めるスケール計算
			const scaleX = windowWidth / targetW;
			const scaleY = windowHeight / targetH;
			const scale = Math.min(scaleX, scaleY);

			const scaledW = targetW * scale;
			const scaledH = targetH * scale;
			const offsetX = (windowWidth - scaledW) / 2;
			const offsetY = (windowHeight - scaledH) / 2;

			canvasElement.style.width = targetW + "px";
			canvasElement.style.height = targetH + "px";
			canvasElement.style.transform = `translate(${offsetX}px, ${offsetY}px) scale(${scale})`;
			canvasElement.style.transformOrigin = "top left";
		}
	}

	// 描画バッファの再作成
	if (textGraphics) textGraphics.remove();
	if (bgGraphics) bgGraphics.remove();
	textGraphics = createGraphics(targetW, targetH);
	bgGraphics = createGraphics(targetW, targetH);

	triggerAnimation();
}

/**
 * キーボード入力時の処理
 */
function keyPressed() {
	if (key === "r" || key === "R") {
		startRealtimeRecording();
	} else if (key === "s" || key === "S") {
		stopRecording();
	}
}

/**
 * テキストを描画し、ピクセルデータを解析してディスクの配列を生成する関数
 */
function generateDisks() {
	if (!textGraphics || width === 0 || height === 0) return;

	textGraphics.clear();
	textGraphics.background(0);
	textGraphics.fill(255);
	textGraphics.textAlign(CENTER, CENTER);
	textGraphics.textFont(appState.fontFamily);
	textGraphics.textStyle(appState.isBold ? BOLD : NORMAL);
	textGraphics.textSize(height * appState.textSizeRatio);

	const lines = appState.textString.split("\n");
	const currentText =
		lines[currentLineIndex] !== undefined ? lines[currentLineIndex] : "";
	textGraphics.text(currentText, width / 2, height / 2);

	textGraphics.loadPixels();

	diskObjects = [];

	const columnsCount = Math.floor(width / appState.gridSize);
	const rowsCount = Math.floor(height / appState.gridSize);

	// 画面中央に配置するためのオフセット計算
	const offsetX = (width - columnsCount * appState.gridSize) / 2;
	const offsetY = (height - rowsCount * appState.gridSize) / 2;

	// テキスト領域のX座標の最小・最大を求める(アニメーション進行の基準用)
	let minColumn = columnsCount;
	let maxColumn = 0;

	// 一時的な配列を作成し、テキストが含まれる列の範囲を決定
	const tempDisks = [];

	for (let rowIndex = 0; rowIndex < rowsCount; rowIndex++) {
		for (let columnIndex = 0; columnIndex < columnsCount; columnIndex++) {
			const positionX =
				offsetX + columnIndex * appState.gridSize + appState.gridSize / 2;
			const positionY =
				offsetY + rowIndex * appState.gridSize + appState.gridSize / 2;

			const pixelX = Math.floor(positionX);
			const pixelY = Math.floor(positionY);

			// キャンバス範囲外のピクセルはスキップ
			if (pixelX < 0 || pixelX >= width || pixelY < 0 || pixelY >= height) {
				continue;
			}

			const pixelIndex = (pixelY * textGraphics.width + pixelX) * 4;

			// 赤チャンネルの値を明るさとして使用
			const brightness = textGraphics.pixels[pixelIndex];
			const isTextPart = brightness > 127;

			if (isTextPart) {
				if (columnIndex < minColumn) minColumn = columnIndex;
				if (columnIndex > maxColumn) maxColumn = columnIndex;
			}

			tempDisks.push({
				columnIndex: columnIndex,
				rowIndex: rowIndex,
				positionX: positionX,
				positionY: positionY,
				isTextPart: isTextPart,
			});
		}
	}

	// 利用可能なオブジェクト色を収集
	let activeColors = [
		appState.objColor1,
		appState.objColor2,
		appState.objColor3,
		appState.objColor4,
	];
	// 重複を削除して整理(パレット色数が少ない場合に対応)
	activeColors = [...new Set(activeColors)];

	const textWidthInColumns = Math.max(1, maxColumn - minColumn);

	// 背景(OFF状態のディスク)をbgGraphicsに一度だけ描画してキャッシュする
	if (bgGraphics) {
		bgGraphics.clear();
		const baseBgColor = color(appState.bgColor);
		const offColorValue = lerpColor(
			baseBgColor,
			color(0),
			appState.offColorDarkness,
		).toString("#rrggbb");

		bgGraphics.noStroke();
		if (appState.diskShape === "square") {
			bgGraphics.rectMode(CENTER);
		}
		bgGraphics.fill(offColorValue);

		const scaledGridSize = appState.gridSize * appState.diskScale;
		const cornerRadius = scaledGridSize * 0.2;

		// すべてのグリッド位置にOFFディスクを描画
		for (let rowIndex = 0; rowIndex < rowsCount; rowIndex++) {
			for (let columnIndex = 0; columnIndex < columnsCount; columnIndex++) {
				const positionX =
					offsetX + columnIndex * appState.gridSize + appState.gridSize / 2;
				const positionY =
					offsetY + rowIndex * appState.gridSize + appState.gridSize / 2;
				if (appState.diskShape === "circle") {
					bgGraphics.circle(positionX, positionY, scaledGridSize);
				} else {
					bgGraphics.rect(
						positionX,
						positionY,
						scaledGridSize,
						scaledGridSize,
						cornerRadius,
					);
				}
			}
		}
	}

	// ディスクの最終プロパティを設定(テキスト部分のみ保持)
	for (let index = 0; index < tempDisks.length; index++) {
		const disk = tempDisks[index];
		let onDelay = -1;
		let selectedColor = activeColors[0];

		if (disk.isTextPart) {
			// 左から右への進行度合い(0.0 ~ 1.0)
			const horizontalProgress =
				(disk.columnIndex - minColumn) / textWidthInColumns;
			const baseDelayTime = horizontalProgress * appState.scanDuration;
			const randomAdditionalDelay = random(0, appState.randomDelay);
			onDelay = baseDelayTime + randomAdditionalDelay;

			// ランダムに色を割り当て
			selectedColor = activeColors[Math.floor(random(activeColors.length))];

			diskObjects.push({
				positionX: disk.positionX,
				positionY: disk.positionY,
				onDelay: onDelay,
				targetColor: selectedColor,
			});
		}
	}
}

/**
 * ディスクを描画する関数。バッチ処理により軽量化を図る。
 * @param {p5.Graphics | Window} graphicsContext 描画先のコンテキスト
 * @param {number} scaleMultiplier 解像度スケーリング用の乗数
 */
function drawDisks(graphicsContext, scaleMultiplier) {
	const elapsedMillis = currentAppTime - animationStartTime;

	// ループアニメーション用の時間計算
	const phase1MaxTime = appState.scanDuration + appState.randomDelay;
	const cycleDuration =
		phase1MaxTime * 2 + appState.holdDuration + appState.waitDuration;
	const currentLoopTime = elapsedMillis % cycleDuration;

	// 描画回数を減らすため、色ごとにONのディスクをグループ化
	const colorBatches = {};

	for (let index = 0; index < diskObjects.length; index++) {
		const disk = diskObjects[index];
		let isFlipped = false;

		const offDelay = phase1MaxTime + appState.holdDuration + disk.onDelay;

		// 現在のループ内時間が、表示開始時間と消去開始時間の間であればON
		if (currentLoopTime >= disk.onDelay && currentLoopTime < offDelay) {
			isFlipped = true;
		}

		// OFFのディスクはbgGraphicsで描画済みなのでスキップ
		if (isFlipped) {
			const currentColor = disk.targetColor;
			if (!colorBatches[currentColor]) {
				colorBatches[currentColor] = [];
			}
			colorBatches[currentColor].push(disk);
		}
	}

	graphicsContext.noStroke();
	if (appState.diskShape === "square") {
		graphicsContext.rectMode(CENTER);
	}

	// 色ごとにバッチ描画
	const scaledGridSize =
		appState.gridSize * appState.diskScale * scaleMultiplier;
	const cornerRadius = scaledGridSize * 0.2;

	for (const colorKey in colorBatches) {
		graphicsContext.fill(colorKey);
		const batchArray = colorBatches[colorKey];

		for (let index = 0; index < batchArray.length; index++) {
			const disk = batchArray[index];
			const drawX = disk.positionX * scaleMultiplier;
			const drawY = disk.positionY * scaleMultiplier;

			if (appState.diskShape === "circle") {
				graphicsContext.circle(drawX, drawY, scaledGridSize);
			} else {
				graphicsContext.rect(
					drawX,
					drawY,
					scaledGridSize,
					scaledGridSize,
					cornerRadius,
				);
			}
		}
	}
}

/**
 * アニメーションを最初から再実行する関数
 */
function triggerAnimation() {
	currentLineIndex = 0;
	currentCycleCount = 0;
	generateDisks();
	animationStartTime = currentAppTime;
}

/**
 * デバッグ情報を画面左上に描画する関数
 */
function drawDebugInfo() {
	fill(0, 255, 0);
	noStroke();
	textSize(14);
	textAlign(LEFT, TOP);
	const debugText = [
		`FPS: ${frameRate().toFixed(1)}`,
		`Canvas: ${width} x ${height}`,
		`Line: ${currentLineIndex + 1} / ${appState.textString.split("\n").length}`,
		`Active Disks: ${diskObjects.length}`, // OFFのディスクは含まれない
		`AppTime: ${(currentAppTime / 1000).toFixed(1)}s`,
	];
	for (let index = 0; index < debugText.length; index++) {
		text(debugText[index], 10, 80 + index * 20); // UIボタンと被らないよう少し下げる
	}
}
