const PALETTES = [
    {
        title: "Monochrome",
        comment: "シンプルな白と黒",
        colors: [
            { name: "Black", hex: "#111111", rgb: [17, 17, 17] },
            { name: "White", hex: "#EEEEEE", rgb: [238, 238, 238] }
        ]
    },
    {
        title: "Retro Sunny Living",
        comment: "レトロで温かみのある暖色",
        colors: [
            { name: "NATURAL", hex: "#D6D0C5", rgb: [214, 208, 197] }, 
            { name: "RUBY", hex: "#A6171C", rgb: [166, 23, 28] },
            { name: "SUNNY", hex: "#F1C045", rgb: [241, 192, 69] }
        ]
    },
    {
        title: "Citrus Breeze",
        comment: "爽やかな青と柑橘系の黄色",
        colors: [
            { name: "GUNMETAL", hex: "#20373B", rgb: [32, 55, 59] },
            { name: "LIGHT BLUE", hex: "#C3E7F1", rgb: [195, 231, 241] },
            { name: "MOONSTONE", hex: "#519CAB", rgb: [81, 156, 171] },
            { name: "SAFFRON", hex: "#FFC64F", rgb: [255, 198, 79] }
        ]
    },
    {
        title: "Dreamy Sunset",
        comment: "淡いパステルカラーのグラデーション",
        colors: [
            { name: "Dark Blue", hex: "#11476C", rgb: [17, 71, 108] },
            { name: "Peach", hex: "#FAD6A5", rgb: [250, 214, 165] },
            { name: "Pink", hex: "#F593C4", rgb: [245, 147, 196] },
            { name: "Lavender", hex: "#B8AEE3", rgb: [184, 174, 227] },
            { name: "Sky Blue", hex: "#77CAE3", rgb: [119, 202, 227] }
        ]
    },
    {
        title: "Bold Modernism",
        comment: "モダンなビビッドピンクと無彩色",
        colors: [
            { name: "Slate", hex: "#36434A", rgb: [54, 67, 74] },
            { name: "Camouflage Sand", hex: "#E5D4C8", rgb: [229, 212, 200] },
            { name: "Magenta", hex: "#FF4777", rgb: [255, 71, 119] }
        ]
    },
    {
        title: "Fresh Orange",
        comment: "明るいオレンジとフレッシュな水色",
        colors: [
            { name: "Zéphir", hex: "#FEE4B8", rgb: [254, 228, 184] },
            { name: "Mistral", hex: "#A3DFF1", rgb: [163, 223, 241] },
            { name: "Solara", hex: "#FFC065", rgb: [255, 192, 101] },
            { name: "Pulpe", hex: "#FFA43A", rgb: [255, 164, 58] }
        ]
    },
    {
        title: "Classic Marine",
        comment: "クラシックなトリコロール",
        colors: [
            { name: "Off White", hex: "#ECE1D5", rgb: [236, 225, 213] },
            { name: "Deep Red", hex: "#7C170D", rgb: [124, 23, 13] },
            { name: "Navy Blue", hex: "#141A45", rgb: [20, 26, 69] }
        ]
    },
    {
        title: "Retro Sci-Fi",
        comment: "ポップな赤と緑の補色対比",
        colors: [
            { name: "Deep Green", hex: "#2E5C58", rgb: [46, 92, 88] },
            { name: "Dark Maroon", hex: "#7B161E", rgb: [123, 22, 30] },
            { name: "Orange Red", hex: "#EF3E18", rgb: [239, 62, 24] },
            { name: "Aqua", hex: "#94EEE3", rgb: [148, 238, 227] },
            { name: "Teal", hex: "#33C6BA", rgb: [51, 198, 186] }
        ]
    },
    {
        title: "Bauhaus Geometry",
        comment: "幾何学的な原色構成",
        colors: [
            { name: "Beige", hex: "#E1DCCA", rgb: [225, 220, 202] },
            { name: "Blue", hex: "#1E459F", rgb: [30, 69, 159] },
            { name: "Red", hex: "#CF2A2A", rgb: [207, 42, 42] },
            { name: "Yellow", hex: "#FABD32", rgb: [250, 189, 50] }
        ]
    },
    {
        title: "Dynamic Sport",
        comment: "アクティブでスポーティーなマルチカラー",
        colors: [
            { name: "BLUE", hex: "#2267B1", rgb: [34, 103, 177] },
            { name: "GOLD", hex: "#F7D232", rgb: [247, 210, 50] },
            { name: "ORANGE", hex: "#F36F36", rgb: [243, 111, 54] },
            { name: "GREEN", hex: "#5DC3AB", rgb: [93, 195, 171] }
        ]
    },
    {
        title: "Fruit Salad",
        comment: "鮮やかな青と黄色のコントラスト",
        colors: [
            { name: "Midnight", hex: "#292E4F", rgb: [41, 46, 79] },
            { name: "Periwinkle", hex: "#9EB6F8", rgb: [158, 182, 248] },
            { name: "Royal Blue", hex: "#386CD4", rgb: [56, 108, 212] },
            { name: "Mustard", hex: "#E2AD3E", rgb: [226, 173, 62] },
            { name: "Lemon", hex: "#F3D959", rgb: [243, 217, 89] }
        ]
    }
];

const stateComments = {
    textString: "表示するテキスト",
    fontFamily: "テキストのフォント",
    isBold: "テキストを太字にするかどうか",
    gridSize: "1つのディスクが占めるグリッドのサイズ(ピクセル)",
    diskScale: "グリッドサイズに対するディスク自体の大きさの比率(0.1 ~ 1.5)",
    diskShape: "ディスクの形状(circle または square)",
    textSizeRatio: "画面の高さに対するテキストサイズの比率",
    scanDuration: "左から右へ文字が表示されるまでにかかる基本時間(ミリ秒)",
    randomDelay: "ピクセルごとに付与される表示タイミングのランダムな遅延幅(ミリ秒)",
    holdDuration: "表示完了後に待機する時間(ミリ秒)",
    waitDuration: "消去完了後に次の表示まで待機する時間(ミリ秒)",
    paletteIndex: "選択中のカラーパレットのインデックス",
    bgColor: "背景色(ディスクがOFFの時のベース色にも影響)",
    objColor1: "オブジェクト(ONのディスク)の色1",
    objColor2: "オブジェクト(ONのディスク)の色2",
    objColor3: "オブジェクト(ONのディスク)の色3",
    objColor4: "オブジェクト(ONのディスク)の色4",
    offColorDarkness: "OFF状態のディスクの暗さ(背景色に乗算される黒の割合)",
    videoResolution: "出力解像度とアスペクト比。Window Size以外を選ぶとキャンバスの縦横比と解像度が固定される",
    exportScale: "高解像度書き出し時の拡大倍率",
    debugMode: "デバッグ情報の表示有無"
};

const EXPORT_FPS = 60;
