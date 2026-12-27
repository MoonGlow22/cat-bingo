// Update this after publishing the site link (placeholder)
const SITE_URL = "https://cat-bingo.pages.dev";

// 3 rows x 4 columns — Moo Moos side by side, Calico and Tortie side by side
const CATEGORIES = [
  "Orange 🍊",
  "Void",
  "Snow White",
  "Tabby",

  "Ash",
  "Calico",
  "Tortie",
  "Tuxedo",

  "Moo Moo",
  "Yellow Moo Moo",
  "Gray Moo Moo",
  "Bonus (misc / non-cats ok)"
];

const state = CATEGORIES.map(() => ({
  layout: "auto",
  photos: []
}));

let activeCellIndex = null;

const bingoGrid = document.getElementById("bingoGrid");
const editorModal = document.getElementById("editorModal");
const modalTitle = document.getElementById("modalTitle");
const modalPreviewCanvas = document.getElementById("modalPreviewCanvas");
const closeModalBtn = document.getElementById("closeModalBtn");
const saveModalBtn = document.getElementById("saveModalBtn");
const modalFileInput = document.getElementById("modalFileInput");
const layoutSelect = document.getElementById("layoutSelect");
const photoList = document.getElementById("photoList");
const exportBtn = document.getElementById("exportBtn");
const clearBtn = document.getElementById("clearBtn");
const userNameInput = document.getElementById("userNameInput");

function initGrid() {
  bingoGrid.innerHTML = "";
  CATEGORIES.forEach((name, idx) => {
    const card = document.createElement("div");
    card.className = "cell-card";
    card.addEventListener("click", () => openModal(idx));

    const preview = document.createElement("div");
    preview.className = "cell-preview";

    const canvas = document.createElement("canvas");
    canvas.width = 400;
    canvas.height = 400;
    canvas.id = `cell-canvas-${idx}`;

    const placeholder = document.createElement("span");
    placeholder.className = "cell-placeholder";
    placeholder.id = `cell-placeholder-${idx}`;
    placeholder.textContent = "+ Add Photo";

    preview.appendChild(canvas);
    preview.appendChild(placeholder);

    const label = document.createElement("div");
    label.className = "cell-label";
    label.textContent = name;

    card.appendChild(preview);
    card.appendChild(label);
    bingoGrid.appendChild(card);

    drawCell(idx, canvas.getContext("2d"), 0, 0, canvas.width, canvas.height);
  });
}

function drawCroppedImage(ctx, photo, x, y, w, h) {
  const img = photo.img;
  const targetRatio = w / h;
  const imgRatio = img.width / img.height;

  let baseW, baseH;
  if (imgRatio > targetRatio) {
    baseH = img.height;
    baseW = baseH * targetRatio;
  } else {
    baseW = img.width;
    baseH = baseW / targetRatio;
  }

  const cropW = baseW / photo.zoom;
  const cropH = baseH / photo.zoom;

  const maxOffsetX = (img.width - cropW) / 2;
  const maxOffsetY = (img.height - cropH) / 2;

  const sx = (img.width - cropW) / 2 + (photo.panX / 100) * maxOffsetX;
  const sy = (img.height - cropH) / 2 + (photo.panY / 100) * maxOffsetY;

  ctx.drawImage(img, sx, sy, cropW, cropH, x, y, w, h);
}

function drawCell(idx, ctx, x, y, w, h) {
  const cell = state[idx];
  ctx.save();
  ctx.fillStyle = "#efeae2";
  ctx.fillRect(x, y, w, h);

  const count = cell.photos.length;
  const placeholder = document.getElementById(`cell-placeholder-${idx}`);
  if (placeholder) {
    placeholder.style.display = count === 0 ? "block" : "none";
  }

  if (count === 0) {
    ctx.restore();
    return;
  }

  const gap = 4;

  if (count === 1) {
    drawCroppedImage(ctx, cell.photos[0], x, y, w, h);
  } else if (cell.layout === "row") {
    const itemW = (w - gap * (count - 1)) / count;
    cell.photos.forEach((p, i) => {
      drawCroppedImage(ctx, p, x + i * (itemW + gap), y, itemW, h);
    });
  } else if (cell.layout === "col") {
    const itemH = (h - gap * (count - 1)) / count;
    cell.photos.forEach((p, i) => {
      drawCroppedImage(ctx, p, x, y + i * (itemH + gap), w, itemH);
    });
  } else if (cell.layout === "big-top") {
    // 1st photo full width on top, others side by side on the bottom
    const halfH = (h - gap) / 2;
    drawCroppedImage(ctx, cell.photos[0], x, y, w, halfH);
    const rest = cell.photos.slice(1);
    const itemW = (w - gap * (rest.length - 1)) / rest.length;
    rest.forEach((p, i) => {
      drawCroppedImage(ctx, p, x + i * (itemW + gap), y + halfH + gap, itemW, halfH);
    });
  } else if (cell.layout === "big-bottom") {
    // Others side by side on top, 1st photo full width on the bottom
    const halfH = (h - gap) / 2;
    const rest = cell.photos.slice(1);
    const itemW = (w - gap * (rest.length - 1)) / rest.length;
    rest.forEach((p, i) => {
      drawCroppedImage(ctx, p, x + i * (itemW + gap), y, itemW, halfH);
    });
    drawCroppedImage(ctx, cell.photos[0], x, y + halfH + gap, w, halfH);
  } else if (cell.layout === "big-left") {
    // 1st photo tall on the left, others stacked vertically on the right
    const halfW = (w - gap) / 2;
    drawCroppedImage(ctx, cell.photos[0], x, y, halfW, h);
    const rest = cell.photos.slice(1);
    const itemH = (h - gap * (rest.length - 1)) / rest.length;
    rest.forEach((p, i) => {
      drawCroppedImage(ctx, p, x + halfW + gap, y + i * (itemH + gap), halfW, itemH);
    });
  } else if (cell.layout === "big-right") {
    // Others stacked vertically on the left, 1st photo tall on the right
    const halfW = (w - gap) / 2;
    const rest = cell.photos.slice(1);
    const itemH = (h - gap * (rest.length - 1)) / rest.length;
    rest.forEach((p, i) => {
      drawCroppedImage(ctx, p, x, y + i * (itemH + gap), halfW, itemH);
    });
    drawCroppedImage(ctx, cell.photos[0], x + halfW + gap, y, halfW, h);
  } else {
    // Auto Grid
    const cols = Math.ceil(Math.sqrt(count));
    const rows = Math.ceil(count / cols);
    const itemW = (w - gap * (cols - 1)) / cols;
    const itemH = (h - gap * (rows - 1)) / rows;

    cell.photos.forEach((p, i) => {
      const r = Math.floor(i / cols);
      const c = i % cols;
      drawCroppedImage(
        ctx,
        p,
        x + c * (itemW + gap),
        y + r * (itemH + gap),
        itemW,
        itemH
      );
    });
  }

  ctx.restore();
}

function refreshCellPreview(idx) {
  const canvas = document.getElementById(`cell-canvas-${idx}`);
  if (canvas) {
    drawCell(idx, canvas.getContext("2d"), 0, 0, canvas.width, canvas.height);
  }
  if (activeCellIndex === idx) {
    const mCtx = modalPreviewCanvas.getContext("2d");
    drawCell(idx, mCtx, 0, 0, modalPreviewCanvas.width, modalPreviewCanvas.height);
  }
}

function openModal(idx) {
  activeCellIndex = idx;
  modalTitle.textContent = `Edit: ${CATEGORIES[idx]}`;
  layoutSelect.value = state[idx].layout;
  renderModalPhotoList();
  refreshCellPreview(idx);
  editorModal.classList.remove("hidden");
}

function closeModal() {
  if (activeCellIndex !== null) {
    refreshCellPreview(activeCellIndex);
  }
  activeCellIndex = null;
  editorModal.classList.add("hidden");
}

closeModalBtn.addEventListener("click", closeModal);
saveModalBtn.addEventListener("click", closeModal);

layoutSelect.addEventListener("change", () => {
  if (activeCellIndex === null) return;
  state[activeCellIndex].layout = layoutSelect.value;
  refreshCellPreview(activeCellIndex);
});

modalFileInput.addEventListener("change", (e) => {
  if (activeCellIndex === null) return;
  const files = Array.from(e.target.files);
  files.forEach((file) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        state[activeCellIndex].photos.push({
          img,
          dataUrl: ev.target.result,
          zoom: 1,
          panX: 0,
          panY: 0
        });
        renderModalPhotoList();
        refreshCellPreview(activeCellIndex);
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });
  modalFileInput.value = "";
});

function renderModalPhotoList() {
  photoList.innerHTML = "";
  const cell = state[activeCellIndex];

  if (cell.photos.length === 0) {
    const empty = document.createElement("p");
    empty.style.color = "#777";
    empty.style.textAlign = "center";
    empty.textContent = "No photos added yet. Click '+ Add Photo(s)' above.";
    photoList.appendChild(empty);
    return;
  }

  cell.photos.forEach((photo, pIdx) => {
    const item = document.createElement("div");
    item.className = "photo-item";

    const thumb = document.createElement("div");
    thumb.className = "photo-thumb";
    const imgEl = document.createElement("img");
    imgEl.src = photo.dataUrl;
    thumb.appendChild(imgEl);

    const controls = document.createElement("div");
    controls.className = "photo-controls";

    const makeSlider = (labelText, prop, min, max, step, val) => {
      const row = document.createElement("div");
      row.className = "slider-row";

      const label = document.createElement("span");
      label.textContent = labelText;

      const input = document.createElement("input");
      input.type = "range";
      input.min = min;
      input.max = max;
      input.step = step;
      input.value = val;

      const valText = document.createElement("span");
      valText.textContent = prop === "zoom" ? `${val}x` : `${val}%`;

      input.addEventListener("input", () => {
        photo[prop] = parseFloat(input.value);
        valText.textContent = prop === "zoom" ? `${photo[prop]}x` : `${photo[prop]}%`;
        refreshCellPreview(activeCellIndex);
      });

      row.appendChild(label);
      row.appendChild(input);
      row.appendChild(valText);
      return row;
    };

    controls.appendChild(makeSlider("Zoom", "zoom", 1, 3, 0.1, photo.zoom));
    controls.appendChild(makeSlider("Pan X", "panX", -100, 100, 1, photo.panX));
    controls.appendChild(makeSlider("Pan Y", "panY", -100, 100, 1, photo.panY));

    const actions = document.createElement("div");
    actions.className = "photo-actions";

    // Move up button
    const upBtn = document.createElement("button");
    upBtn.className = "btn small";
    upBtn.textContent = "↑";
    upBtn.title = "Move Up";
    upBtn.disabled = pIdx === 0;
    upBtn.addEventListener("click", () => {
      if (pIdx === 0) return;
      [cell.photos[pIdx - 1], cell.photos[pIdx]] = [cell.photos[pIdx], cell.photos[pIdx - 1]];
      renderModalPhotoList();
      refreshCellPreview(activeCellIndex);
    });

    // Move down button
    const downBtn = document.createElement("button");
    downBtn.className = "btn small";
    downBtn.textContent = "↓";
    downBtn.title = "Move Down";
    downBtn.disabled = pIdx === cell.photos.length - 1;
    downBtn.addEventListener("click", () => {
      if (pIdx === cell.photos.length - 1) return;
      [cell.photos[pIdx], cell.photos[pIdx + 1]] = [cell.photos[pIdx + 1], cell.photos[pIdx]];
      renderModalPhotoList();
      refreshCellPreview(activeCellIndex);
    });

    const removeBtn = document.createElement("button");
    removeBtn.className = "btn danger small";
    removeBtn.textContent = "Remove";
    removeBtn.addEventListener("click", () => {
      cell.photos.splice(pIdx, 1);
      renderModalPhotoList();
      refreshCellPreview(activeCellIndex);
    });

    actions.appendChild(upBtn);
    actions.appendChild(downBtn);
    actions.appendChild(removeBtn);
    controls.appendChild(actions);

    item.appendChild(thumb);
    item.appendChild(controls);
    photoList.appendChild(item);
  });
}

clearBtn.addEventListener("click", () => {
  if (!confirm("Clear all photos from every square?")) return;
  userNameInput.value = "";
  state.forEach((cell, idx) => {
    cell.photos = [];
    cell.layout = "auto";
    refreshCellPreview(idx);
  });
});

exportBtn.addEventListener("click", async () => {
  const userName = userNameInput.value.trim();
  const cols = 4;
  const rows = 3;
  const cellW = 360;
  const imgH = 360;
  const labelH = 54;
  const cellH = imgH + labelH;
  const gap = 20;
  const pad = 40;
  const headerH = userName ? 132 : 100;
  const footerH = 185;

  const canvasW = pad * 2 + cols * cellW + (cols - 1) * gap;
  const canvasH = pad + headerH + rows * cellH + (rows - 1) * gap + footerH + pad;

  const canvas = document.getElementById("exportCanvas");
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext("2d");

  // Background
  ctx.fillStyle = "#f4f1ea";
  ctx.fillRect(0, 0, canvasW, canvasH);

  // Title
  ctx.fillStyle = "#2b2623";
  ctx.font = "bold 56px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("CAT BINGO", canvasW / 2, pad + (userName ? 38 : headerH / 2 - 10));

  // Optional user name subtitle directly under "CAT BINGO"
  if (userName) {
    ctx.fillStyle = "#5c534c";
    ctx.font = "600 28px system-ui, -apple-system, sans-serif";
    ctx.fillText(`Bingo card from ${userName}`, canvasW / 2, pad + 88);
  }

  // Background
  ctx.fillStyle = "#f4f1ea";
  ctx.fillRect(0, 0, canvasW, canvasH);

  // Title
  ctx.fillStyle = "#2b2623";
  ctx.font = "bold 56px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("CAT BINGO", canvasW / 2, pad + headerH / 2 - 10);

  // Draw 3x4 cells
  for (let i = 0; i < CATEGORIES.length; i++) {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const x = pad + c * (cellW + gap);
    const y = pad + headerH + r * (cellH + gap);

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(x, y, cellW, cellH);

    drawCell(i, ctx, x, y, cellW, imgH);

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(x, y + imgH, cellW, labelH);

    ctx.fillStyle = "#2b2623";
    ctx.font = "bold 24px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(CATEGORIES[i], x + cellW / 2, y + imgH + labelH / 2);

    ctx.strokeStyle = "#2b2623";
    ctx.lineWidth = 4;
    ctx.strokeRect(x, y, cellW, cellH);
    ctx.beginPath();
    ctx.moveTo(x, y + imgH);
    ctx.lineTo(x + cellW, y + imgH);
    ctx.stroke();
  }

  // Footer section: QR code on the left, text next to it, credit on the right
  const footerTop = pad + headerH + rows * cellH + (rows - 1) * gap + 24;
  const qrSize = 128;
  const qrX = pad;
  const qrY = footerTop + 6;
  const textX = qrX + qrSize + 28;

  // Generate QR code and draw it on the bottom left
  const hiddenQr = document.getElementById("hiddenQr");
  hiddenQr.innerHTML = "";

  if (typeof QRCode !== "undefined") {
    new QRCode(hiddenQr, {
      text: SITE_URL,
      width: qrSize,
      height: qrSize,
      colorDark: "#2b2623",
      colorLight: "#ffffff",
      correctLevel: QRCode.CorrectLevel.M
    });

    await new Promise((res) => setTimeout(res, 120));
    const qrCanvas = hiddenQr.querySelector("canvas");
    const qrImg = hiddenQr.querySelector("img");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(qrX - 6, qrY - 6, qrSize + 12, qrSize + 12);
    ctx.strokeStyle = "#2b2623";
    ctx.lineWidth = 3;
    ctx.strokeRect(qrX - 6, qrY - 6, qrSize + 12, qrSize + 12);

    if (qrCanvas) {
      ctx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);
    } else if (qrImg) {
      ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);
    }
  }

  // Call-to-action text and URL next to the QR code
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillStyle = "#2b2623";
  ctx.font = "bold 30px system-ui, -apple-system, sans-serif";
  ctx.fillText("make your own cat bingo:", textX, qrY + 26);

  ctx.fillStyle = "#4d433b";
  ctx.font = "24px system-ui, -apple-system, sans-serif";
  ctx.fillText(SITE_URL, textX, qrY + 72);

  // Credit text on the right, vertically aligned with the QR code and link
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#6b6057";
  ctx.font = "500 20px system-ui, -apple-system, sans-serif";
  ctx.fillText("website made by MoonGlow22", canvasW - pad, qrY + qrSize / 2);

  const link = document.createElement("a");
  link.download = "cat-bingo.png";
  link.href = canvas.toDataURL("image/png");
  link.click();
});

// Save and Load (Local JSON)
const saveProgressBtn = document.getElementById("saveProgressBtn");
const loadProgressInput = document.getElementById("loadProgressInput");
const saveModal = document.getElementById("saveModal");
const closeSaveModalBtn = document.getElementById("closeSaveModalBtn");
const cancelSaveBtn = document.getElementById("cancelSaveBtn");
const confirmSaveBtn = document.getElementById("confirmSaveBtn");

function closeSaveModal() {
  saveModal.classList.add("hidden");
}

saveProgressBtn.addEventListener("click", () => {
  saveModal.classList.remove("hidden");
});

closeSaveModalBtn.addEventListener("click", closeSaveModal);
cancelSaveBtn.addEventListener("click", closeSaveModal);

confirmSaveBtn.addEventListener("click", () => {
  const payload = {
    version: 1,
    userName: userNameInput.value.trim(),
    categories: CATEGORIES,
    cells: state.map((cell) => ({
      layout: cell.layout,
      photos: cell.photos.map((p) => ({
        dataUrl: p.dataUrl,
        zoom: p.zoom,
        panX: p.panX,
        panY: p.panY
      }))
    }))
  };

  const blob = new Blob([JSON.stringify(payload)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.download = "cat-bingo-save.json";
  link.href = url;
  link.click();
  URL.revokeObjectURL(url);

  closeSaveModal();
});

loadProgressInput.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (ev) => {
    try {
      const data = JSON.parse(ev.target.result);
      if (!data.cells || !Array.isArray(data.cells)) {
        alert("Invalid save file.");
        return;
      }

      userNameInput.value = typeof data.userName === "string" ? data.userName : "";

      data.cells.forEach((savedCell, idx) => {
        if (!state[idx]) return;
        state[idx].layout = savedCell.layout || "auto";
        state[idx].photos = [];

        if (!Array.isArray(savedCell.photos) || savedCell.photos.length === 0) {
          refreshCellPreview(idx);
          return;
        }

        savedCell.photos.forEach((p) => {
          const img = new Image();
          img.onload = () => {
            state[idx].photos.push({
              img,
              dataUrl: p.dataUrl,
              zoom: p.zoom ?? 1,
              panX: p.panX ?? 0,
              panY: p.panY ?? 0
            });
            refreshCellPreview(idx);
          };
          img.src = p.dataUrl;
        });
      });
    } catch {
      alert("Could not read the save file.");
    }
  };
  reader.readAsText(file);
  loadProgressInput.value = "";
});

initGrid();
