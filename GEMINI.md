# GEMINI.md — 大學部線性代數視覺化專案 (Linear Algebra Visualization)

## 1. 專案願景與教學理念 (Project Vision & Pedagogy)

本專案旨在打造一個本地端執行的互動式視覺化工具（現階段以本地操作與確認為主，暫不對外發佈為網站），將大學部線性代數（Undergraduate Linear Algebra）的核心概念與公式轉化為直覺的 2D/3D 幾何視覺化，幫助學生跨越「會算矩陣，但不知道公式在幹嘛」的門檻。

### 核心教學原則
- **公式與幾何即時連動 (Formula-Geometry Sync)**：修改矩陣元素、拖曳向量端點或調整參數時，右側／下方的數學公式（LaTeX）與幾何圖形必須即時同步更新。
- **色彩語意一致 (Consistent Color Coding)**：公式中的符號與圖形中的物件使用相同色系（例如：第一行向量與基底 $\hat{i}$ 使用藍色、第二行向量與 $\hat{j}$ 使用珊瑚紅、特徵向量使用翠綠色、轉換後結果使用琥珀金），降低認知負荷。
- **連續變換動畫 (Continuous Transformation)**：線性變換不應只是瞬間跳轉，需支援 $t \in [0, 1]$ 的插值動畫（播放／暫停／拖曳進度條），讓學生親眼看見空間如何被拉伸、旋轉、剪切或壓扁。
- **引導式探索 (Guided Discovery)**：每個單元都應內建經典預設範例（Presets，如旋轉矩陣、剪切矩陣、奇異矩陣、投影矩陣）以及「觀察重點／直覺小問答」，讓學生不需要先手動輸入數字就能開始探索。
- **雙語術語對照**：介面與講解使用**繁體中文**，重要數學專有名詞於首次出現或標題處並列**英文原文**（例如：`特徵值 (Eigenvalue)`、`奇異值分解 (SVD)`），方便對接原文教科書。

---

## 2. 核心教學單元規劃 (Curriculum Roadmap)

依照大學部線性代數標準課程架構，採模組化設計逐步建置：

1. **單元一：向量、線性組合與張成空間 (Vectors, Linear Combinations & Span)**
   - 向量加法、純量乘法、線性組合 $c_1\mathbf{v}_1 + c_2\mathbf{v}_2$
   - 張成空間 (Span)、線性獨立與線性相依 (Linear Independence / Dependence) 的幾何意義（共線、共面）
2. **單元二：矩陣與線性變換 (Matrices as Linear Transformations)**
   - 追蹤基底向量 $\hat{i}, \hat{j}, \hat{k}$ 的落點即為矩陣的行向量
   - 網格變形動畫：旋轉、縮放、鏡射、剪切 (Shear)
   - 矩陣乘法 $AB$ 作為「連續兩次變換的合成」與非交換性 ($AB \neq BA$)
3. **單元三：行列式 (Determinant)**
   - 2D 有號面積縮放倍率、3D 有號體積縮放倍率
   - $\det(A) < 0$ 的空間翻轉（定向反轉）與 $\det(A) = 0$ 的維度坍縮（降維）
4. **單元四：線性方程組與四大基本子空間 (Linear Systems & Four Fundamental Subspaces)**
   - 列視角 (Row Picture) vs. 行視角 (Column Picture)
   - 高斯消去法 (Gaussian Elimination / RREF) 步驟視覺化
   - 行空間 $C(A)$、零空間 $N(A)$、列空間 $C(A^T)$、左零空間 $N(A^T)$ 與秩-零度定理 (Rank-Nullity Theorem)
5. **單元五：內積、正交、投影與最小平方法 (Inner Product, Orthogonality & Least Squares)**
   - 內積與夾角、向量正交投影到直線／平面
   - 格拉姆-施密特正交化 (Gram-Schmidt Process) 動畫步驟
   - 最小平方法 (Least Squares, $A^T A \hat{\mathbf{x}} = A^T \mathbf{b}$) 的誤差向量正交幾何意義
6. **單元六：特徵值、特徵向量與對角化 (Eigenvalues, Eigenvectors & Diagonalization)**
   - 在變換下「方向不變、僅做縮放」的特徵向量 ($A\mathbf{v} = \lambda\mathbf{v}$)
   - 實數特徵值 vs. 複數特徵值（旋轉＋縮放）
   - 對角化 $A = PDP^{-1}$ 作為「切換到特徵基底」與矩陣次方 $A^n$ 的長期演化
7. **單元七：奇異值分解與應用 (SVD & Applications)**
   - $A = U \Sigma V^T$ 在單位圓／單位球上的三階段分解：旋轉 ($V^T$) → 沿軸縮放 ($\Sigma$) → 再旋轉 ($U$)
   - 低秩近似 (Low-Rank Approximation) 與主成分分析 (PCA) 幾何直覺

---

## 3. 技術棧規範 (Tech Stack)

> 若後續有調整需求，請優先更新本節再進行開發。

- **前端框架**：React + TypeScript + Vite
- **樣式系統**：Tailwind CSS（支援深色／淺色模式，預設以高對比、護眼的現代學術／深色畫布風格為主）
- **2D 視覺化**：HTML5 Canvas 或 SVG（支援縮放、平移、高 DPI 清晰度、直接拖曳向量端點）
- **3D 視覺化**：Three.js (`@react-three/fiber` + `@react-three/drei`)，支援軌道視角控制 (OrbitControls) 與 3D 網格／平面／箭頭渲染
- **數學公式排版**：KaTeX（支援動態套用色彩 `\textcolor{}{}` 與行內／區塊矩陣排版）
- **數值運算核心**：純 TypeScript 實作於 `src/math/`（與 UI 完全解耦）；複雜分解（如一般矩陣 SVD、複數特徵值）可視需求引入輕量數學函式庫並封裝於統一介面後
- **測試框架**：Vitest（所有數學運算與邊界條件皆須撰寫單元測試）

---

## 4. 建議專案目錄結構 (Directory Structure)

```text
src/
├── math/                  # 純數學運算核心（向量、矩陣、RREF、特徵值、SVD 等，零 UI 依賴）
│   ├── vector.ts
│   ├── matrix.ts
│   ├── decomposition.ts
│   └── __tests__/         # Vitest 數學單元測試
├── components/
│   ├── layout/            # 導覽列、側邊單元選單、分割視窗排版
│   ├── math-ui/           # KaTeX 渲染器、互動矩陣輸入框、顏色標記公式元件
│   └── viz/               # 共用 2D Canvas / 3D Three.js 座標軸、網格、向量箭頭元件
├── modules/               # 各教學單元獨立資料夾（便於平行開發與維護）
│   ├── 01-vectors-span/
│   ├── 02-linear-transforms/
│   ├── 03-determinant/
│   ├── 04-subspaces/
│   ├── 05-orthogonality/
│   ├── 06-eigen/
│   └── 07-svd/
├── constants/
│   └── colors.ts          # 全站統一的數學物件語意配色表
└── App.tsx
```

---

## 5. 工程與視覺化開發規範 (Engineering Guidelines)

### 數學正確性與數值穩定性
- **浮點數容錯**：判斷零值、奇異矩陣 ($\det(A) = 0$) 或線性相依時，一律使用統一常數 `EPSILON = 1e-9`，避免浮點誤差造成誤判。
- **數值顯示格式化**：介面顯示數值時需處理 `-0.00` 顯示為 `0`，過小數值（$|x| < 10^{-9}$）歸零，並保持簡潔的小數位數（預設最多 2 位，整數不顯示多餘小數點）。
- **邊界情境**：每個視覺化單元都必須妥善處理退化情形（例如：零向量、奇異矩陣、無實數特徵值、無解／無限多解的方程組），並以清楚的提示語向學生解釋發生了什麼幾何現象。

### 效能與互動體驗
- **動畫效能**：60fps 的動畫插值與拖曳互動應在 `requestAnimationFrame` 或 Three.js `useFrame` 中處理，避免每一幀都觸發不必要的 React 全樹重新渲染。
- **響應式與易用性**：畫布應隨視窗大小自動調整解析度（處理 `devicePixelRatio`）；提供「重置視角 (Reset View)」與「重設矩陣 (Reset)」按鈕。

### 程式碼風格
- 程式碼、變數命名、型別定義與技術註解使用簡潔英文；UI 文案、教學說明與範例名稱使用**繁體中文**。
- 每個新增或修改的數學函式必須同步補上對應的 Vitest 測試案例（包含一般案例與退化／邊界案例）。

---

## 6. AI 協作指引 (Instructions for Gemini)

1. **先確認數學，再寫視覺化**：實作新單元時，先在 `src/math/` 建立並測試純數學邏輯，確保公式與數值無誤後，再連接 2D/3D 視覺化與 UI。
2. **堅持直覺與教學價值**：新增互動元件時，思考「這個操作能讓學生看懂哪一個公式的意義？」，避免堆砌無助於理解的複雜控制項。
3. **維持色彩一致性**：引用 `src/constants/colors.ts` 中的語意色碼，確保 LaTeX 公式與畫布向量顏色完全對應。
4. **審慎引入依賴**：安裝新的 npm 套件前，先確認是否必要並優先選擇輕量、維護良好的套件。
5. **漸進式交付**：以「可完整操作單一教學單元」為最小里程碑（MVP），每次實作完一個單元應確保 build 通過且數學測試全數通過。
