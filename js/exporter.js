// フリー録画(リアルタイム)用変数
let mediaRecorder;
let recordedChunks = [];
let isRecording = false;
let recordingStartMillis = 0;

// オフラインレンダリング(WebCodecs API)用変数
let isOfflineRendering = false;
let renderFrameCount = 0;
let totalRenderFrames = 0;
let offlineMuxer = null;
let offlineVideoEncoder = null;

/**
 * フリー録画時のインジケーターを更新する関数
 */
function updateRealtimeRecordingIndicator() {
	const elapsedMillis = millis() - recordingStartMillis;
	const elapsedSeconds = Math.floor(elapsedMillis / 1000);
	const minutes = String(Math.floor(elapsedSeconds / 60)).padStart(2, "0");
	const seconds = String(elapsedSeconds % 60).padStart(2, "0");

	document.getElementById("recording-time").innerText =
		`REC ${minutes}:${seconds}`;
}

/**
 * 現在の日時をフォーマットして返す関数
 */
function getFormattedDate() {
	const now = new Date();
	const y = now.getFullYear();
	const m = String(now.getMonth() + 1).padStart(2, "0");
	const d = String(now.getDate()).padStart(2, "0");
	const h = String(now.getHours()).padStart(2, "0");
	const min = String(now.getMinutes()).padStart(2, "0");
	const s = String(now.getSeconds()).padStart(2, "0");
	return `${y}_${m}${d}_${h}${min}${s}`;
}

/**
 * 高解像度で画像を書き出し、同時にJSONCも保存する関数
 */
function exportHighResImage() {
	const exportWidth = width * appState.exportScale;
	const exportHeight = height * appState.exportScale;

	// 書き出し用の一時的なGraphicsを作成
	const exportGraphics = createGraphics(exportWidth, exportHeight);
	exportGraphics.background(appState.bgColor);

	// 高解像度用の背景(OFFディスク)を描画
	const baseBgColor = color(appState.bgColor);
	const offColorValue = lerpColor(
		baseBgColor,
		color(0),
		appState.offColorDarkness,
	).toString("#rrggbb");
	exportGraphics.noStroke();
	if (appState.diskShape === "square") {
		exportGraphics.rectMode(CENTER);
	}
	exportGraphics.fill(offColorValue);

	const columnsCount = Math.floor(width / appState.gridSize);
	const rowsCount = Math.floor(height / appState.gridSize);
	const offsetX = (width - columnsCount * appState.gridSize) / 2;
	const offsetY = (height - rowsCount * appState.gridSize) / 2;
	const scaledGridSize =
		appState.gridSize * appState.diskScale * appState.exportScale;
	const cornerRadius = scaledGridSize * 0.2;

	for (let rowIndex = 0; rowIndex < rowsCount; rowIndex++) {
		for (let columnIndex = 0; columnIndex < columnsCount; columnIndex++) {
			const positionX =
				(offsetX + columnIndex * appState.gridSize + appState.gridSize / 2) *
				appState.exportScale;
			const positionY =
				(offsetY + rowIndex * appState.gridSize + appState.gridSize / 2) *
				appState.exportScale;
			if (appState.diskShape === "circle") {
				exportGraphics.circle(positionX, positionY, scaledGridSize);
			} else {
				exportGraphics.rect(
					positionX,
					positionY,
					scaledGridSize,
					scaledGridSize,
					cornerRadius,
				);
			}
		}
	}

	// スケールを乗算してONのディスクを描画
	drawDisks(exportGraphics, appState.exportScale);

	const fileNameBase = `FlipDisc_${getFormattedDate()}_${exportWidth}x${exportHeight}`;

	saveCanvas(exportGraphics, fileNameBase, "jpg");
	exportGraphics.remove();
	exportStateToJSONC(fileNameBase);
}

let offlineExportFormat = "mp4";

/**
 * WebCodecs APIを使った高品質なオフライン1ループ録画を開始する関数
 * @param {string} format 'mp4' または 'webm'
 */
function startOfflineRender(format = "mp4") {
	if (isRecording || isOfflineRendering) return;

	offlineExportFormat = (format || "mp4").toLowerCase();
	console.log(
		`[OfflineRender] Start Offline Render (${offlineExportFormat.toUpperCase()}) via WebCodecs API...`,
	);
	isOfflineRendering = true;
	renderFrameCount = 0;

	// 動画の合計時間を計算
	const phase1MaxTime = appState.scanDuration + appState.randomDelay;
	const cycleDuration =
		phase1MaxTime * 2 + appState.holdDuration + appState.waitDuration;
	const linesCount = appState.textString.split("\n").length;
	const targetTime = cycleDuration * linesCount;

	// 必要な総フレーム数を計算 (60fps)
	totalRenderFrames = Math.ceil(targetTime / (1000 / EXPORT_FPS));
	console.log(
		`[OfflineRender] Target Time: ${targetTime}ms, Total Frames: ${totalRenderFrames}`,
	);

	// エンコーダーに渡すサイズは必ず偶数である必要がある
	const encWidth = width % 2 === 0 ? width : width - 1;
	const encHeight = height % 2 === 0 ? height : height - 1;

	try {
		if (offlineExportFormat === "mp4") {
			// MP4 Muxer の初期化
			offlineMuxer = new Mp4Muxer.Muxer({
				target: new Mp4Muxer.ArrayBufferTarget(),
				video: {
					codec: "avc",
					width: encWidth,
					height: encHeight,
					frameRate: EXPORT_FPS,
				},
				fastStart: "in-memory",
			});

			// VideoEncoder の初期化 (H.264 Baseline/Main)
			offlineVideoEncoder = new VideoEncoder({
				output: (chunk, meta) => offlineMuxer.addVideoChunk(chunk, meta),
				error: (e) => {
					console.error("[OfflineRender] VideoEncoder Error:", e);
					isOfflineRendering = false;
					loop();
				},
			});

			offlineVideoEncoder.configure({
				codec: "avc1.42E01E",
				width: encWidth,
				height: encHeight,
				bitrate: 16e6,
				framerate: EXPORT_FPS,
			});
		} else {
			// WebM Muxer の初期化
			offlineMuxer = new WebMMuxer.Muxer({
				target: new WebMMuxer.ArrayBufferTarget(),
				video: {
					codec: "V_VP9",
					width: encWidth,
					height: encHeight,
					frameRate: EXPORT_FPS,
				},
			});

			// VideoEncoder の初期化 (VP9)
			offlineVideoEncoder = new VideoEncoder({
				output: (chunk, meta) => offlineMuxer.addVideoChunk(chunk, meta),
				error: (e) => {
					console.error("[OfflineRender] VideoEncoder Error:", e);
					isOfflineRendering = false;
					loop();
				},
			});

			offlineVideoEncoder.configure({
				codec: "vp09.00.10.08",
				width: encWidth,
				height: encHeight,
				bitrate: 16e6,
				framerate: EXPORT_FPS,
			});
		}
	} catch (e) {
		console.error("[OfflineRender] Setup failed:", e);
		isOfflineRendering = false;
		return;
	}

	// アニメーションの状態を完全にリセット
	currentLineIndex = 0;
	currentCycleCount = 0;
	currentAppTime = 0;
	animationStartTime = 0;
	generateDisks();

	// UI更新
	const ind = document.getElementById("recording-indicator");
	ind.style.display = "flex";
	document.getElementById("recording-time").innerText =
		`Rendering (${offlineExportFormat.toUpperCase()})... 0.00000`;

	// p5.js の通常の自動描画ループを停止
	noLoop();

	// 非同期のレンダリングループを開始
	renderNextFrameOffline();
}

/**
 * WebCodecs APIを使ったレンダリングの1ステップ(バッチ処理で高速化)
 */
async function renderNextFrameOffline() {
	try {
		if (renderFrameCount >= totalRenderFrames) {
			console.log("[OfflineRender] Render loop complete. Flushing encoder...");
			document.getElementById("recording-time").innerText = `Encoding...`;

			await offlineVideoEncoder.flush();
			offlineMuxer.finalize();

			const buffer = offlineMuxer.target.buffer;
			const mimeType =
				offlineExportFormat === "mp4" ? "video/mp4" : "video/webm";
			const ext = offlineExportFormat === "mp4" ? "mp4" : "webm";
			const blob = new Blob([buffer], { type: mimeType });

			const fileNameBase = `FlipDisc_${getFormattedDate()}_${width}x${height}`;
			const url = URL.createObjectURL(blob);
			const anchor = document.createElement("a");
			anchor.href = url;
			anchor.download = `${fileNameBase}_HQ.${ext}`;
			anchor.click();
			URL.revokeObjectURL(url);

			exportStateToJSONC(fileNameBase + "_HQ");

			isOfflineRendering = false;
			document.getElementById("recording-indicator").style.display = "none";
			triggerAnimation();
			loop();

			console.log("[OfflineRender] Successfully saved and completed.");
			return;
		}

		const canvasElement = document.querySelector("canvas");

		// 1回のコールバックで数フレーム処理して高速化しつつ、UIの更新を許可する
		const framesPerBatch = 5;

		for (
			let i = 0;
			i < framesPerBatch && renderFrameCount < totalRenderFrames;
			i++
		) {
			// 仮想時間をフレームレートに合わせて進める
			currentAppTime = renderFrameCount * (1000 / EXPORT_FPS);

			// キャンバスに現在のフレームを描画
			drawCore();

			// CanvasからVideoFrameを生成(マイクロ秒単位で厳密なタイムスタンプを指定)
			const timestampMicro = Math.floor(
				(renderFrameCount * 1000000) / EXPORT_FPS,
			);
			const frame = new VideoFrame(canvasElement, {
				timestamp: timestampMicro,
			});

			// 1秒(60フレーム)ごとにキーフレームを挿入
			const insertKeyframe = renderFrameCount % EXPORT_FPS === 0;

			offlineVideoEncoder.encode(frame, { keyFrame: insertKeyframe });
			frame.close();

			renderFrameCount++;
		}

		// 進捗の更新(小数点以下5桁の比率 0.00000 ~ 1.00000)
		const ratio = renderFrameCount / totalRenderFrames;
		document.getElementById("recording-time").innerText =
			`Ratio: ${ratio.toFixed(5)}`;

		// コンソールログ出力(100フレームごと)
		if (renderFrameCount % 100 < framesPerBatch) {
			console.log(
				`[OfflineRender] Progress: Frame ${renderFrameCount} / ${totalRenderFrames} (${ratio.toFixed(5)})`,
			);
		}

		// 次のバッチを予約(UIをブロックしないようにブラウザに処理を戻す)
		requestAnimationFrame(renderNextFrameOffline);
	} catch (e) {
		console.error("[OfflineRender] Error during renderNextFrameOffline:", e);
		document.getElementById("recording-time").innerText = `Error`;
		isOfflineRendering = false;
		loop(); // p5の描画ループを再開
	}
}

/**
 * 通常のフリー録画(リアルタイム・MediaRecorder)を開始する関数
 */
function startRealtimeRecording() {
	if (isRecording || isOfflineRendering) return;

	const canvasElement = document.querySelector("canvas");
	if (!canvasElement) return;

	const stream = canvasElement.captureStream(60);
	const options = {
		mimeType: "video/webm; codecs=vp9",
		videoBitsPerSecond: 16000000,
	};

	try {
		mediaRecorder = new MediaRecorder(stream, options);
	} catch (e) {
		console.error("MediaRecorder初期化エラー", e);
		mediaRecorder = new MediaRecorder(stream);
	}

	recordedChunks = [];

	mediaRecorder.ondataavailable = (event) => {
		if (event.data && event.data.size > 0) {
			recordedChunks.push(event.data);
		}
	};

	mediaRecorder.onstop = () => {
		const blob = new Blob(recordedChunks, { type: "video/webm" });
		const url = URL.createObjectURL(blob);
		const anchor = document.createElement("a");

		const fileNameBase = `FlipDisc_${getFormattedDate()}_${width}x${height}`;
		anchor.href = url;
		anchor.download = `${fileNameBase}.webm`;
		anchor.click();
		URL.revokeObjectURL(url);

		exportStateToJSONC(fileNameBase);
	};

	mediaRecorder.start();
	isRecording = true;
	recordingStartMillis = millis();

	document.getElementById("recording-indicator").style.display = "flex";
	updateRealtimeRecordingIndicator();
	triggerAnimation();
}

/**
 * 録画を停止する関数(フリー録画用)
 */
function stopRecording() {
	if (isOfflineRendering) {
		console.warn(
			"オフラインレンダリング中は手動で停止できない。自動完了を待つこと。",
		);
		return;
	}
	if (!isRecording) return;
	mediaRecorder.stop();
	isRecording = false;
	document.getElementById("recording-indicator").style.display = "none";
}

/**
 * JSONCフォーマットの文字列を生成する関数
 */
function generateJSONCString() {
	const lines = ["{"];
	const keys = Object.keys(appState);

	for (let index = 0; index < keys.length; index++) {
		const key = keys[index];
		const valueStr = JSON.stringify(appState[key]);
		const isLast = index === keys.length - 1;
		const comma = isLast ? "" : ",";
		const comment = stateComments[key] ? ` // ${stateComments[key]}` : "";
		lines.push(`  "${key}": ${valueStr}${comma}${comment}`);
	}

	lines.push("}");
	return lines.join("\n");
}

/**
 * 状態をJSONCファイルとしてダウンロードする関数
 */
function exportStateToJSONC(baseName) {
	const jsoncContent = generateJSONCString();
	const blob = new Blob([jsoncContent], { type: "application/json" });
	const url = URL.createObjectURL(blob);
	const anchor = document.createElement("a");
	anchor.href = url;
	anchor.download = `${baseName}.jsonc`;
	anchor.click();
	URL.revokeObjectURL(url);
}

/**
 * JSONCファイルの内容を読み込んで状態に反映させる関数
 */
function loadJSONCFile(file) {
	const reader = new FileReader();
	reader.onload = (event) => {
		const content = event.target.result;
		const jsonString = content
			.replace(/\/\/.*$/gm, "")
			.replace(/\/\*[\s\S]*?\*\//g, "");
		try {
			const loadedState = JSON.parse(jsonString);
			for (const key in loadedState) {
				if (Object.hasOwn(appState, key)) {
					appState[key] = loadedState[key];
				}
			}
			updateUIFromState();
			saveHistoryState();
			adjustCanvasSize();
		} catch (error) {
			console.error("JSONCのパースに失敗", error);
			alert(
				"ファイルの読み込みに失敗しました。形式が正しいか確認してください。",
			);
		}
	};
	reader.readAsText(file);
}
