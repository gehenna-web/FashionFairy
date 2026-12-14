// Shrink photos in the browser so several fit within Vercel's upload limit.
const input = document.getElementById("photos");
const button = document.querySelector("#many input[type=submit]");
input.addEventListener("change", async () => {
  button.disabled = true;
  button.value = "Preparing photos...";
  const kept = new DataTransfer();
  for (const file of [...input.files].slice(0, 20)) {
    try {
      const image = await createImageBitmap(file);
      const scale = Math.min(1, 900 / image.width, 1200 / image.height);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise((done) => canvas.toBlob(done, "image/jpeg", 0.8));
      kept.items.add(new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" }));
    } catch {
      kept.items.add(file);
    }
  }
  input.files = kept.files;
  button.disabled = false;
  button.value = "Add to shop";
});
