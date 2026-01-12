document.getElementById("runBtn").addEventListener("click", async () => {
  const files = document.getElementById("pdfs").files;
  const command = document.getElementById("command").value.toLowerCase();
  const status = document.getElementById("status");

  if (files.length === 0) {
    status.innerText = "Please select at least one PDF.";
    return;
  }

  const isCompress = command.includes("compress");

  if (isCompress && files.length !== 1) {
    status.innerText = "Compression requires exactly one PDF.";
    return;
  }

  if (!isCompress && files.length < 2) {
    status.innerText = "Please select at least two PDFs to merge.";
    return;
  }

  const formData = new FormData();
  for (const file of files) {
    formData.append("pdfs", file);
  }
  formData.append("command", command);

  status.innerText = "Processing...";

  try {
    const response = await fetch("http://localhost:3000/upload", {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      status.innerText = await response.text();
      return;
    }

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = isCompress ? "compressed.pdf" : "merged.pdf";
    a.click();

    status.innerText = "Done! File downloaded successfully.";
  } catch (error) {
    status.innerText = "Something went wrong.";
  }
});
