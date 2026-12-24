# Adding your result

Thank you! One result from your machine is the most useful thing you can contribute.
No coding needed. If you have never made a pull request, follow the steps exactly — GitHub does the hard part.

## 1. Get llama.cpp and the test model

**The test model** (3.8 GB, same file everyone uses):
[llama-2-7b.Q4_0.gguf](https://huggingface.co/TheBloke/Llama-2-7B-GGUF/resolve/main/llama-2-7b.Q4_0.gguf)

**llama.cpp** — take the newest release from
[github.com/ggml-org/llama.cpp/releases](https://github.com/ggml-org/llama.cpp/releases):

| Your machine | Download |
| --- | --- |
| Windows, any AMD / Intel / NVIDIA graphics | `llama-bXXXX-bin-win-vulkan-x64.zip` |
| Windows, NVIDIA (optional second run) | the `win-cuda` zip |
| Mac (Apple M-series) | the `macos-arm64` zip (uses Metal) |
| Linux | the `ubuntu-vulkan` zip, or build it yourself |

Unzip it anywhere.

## 2. Run the benchmark

Plug in your laptop, close other heavy programs, then open a terminal in the unzipped folder:

**Windows (PowerShell):**
```powershell
.\llama-bench.exe -m C:\path\to\llama-2-7b.Q4_0.gguf -ngl 100 -fa 0,1
```

**Mac / Linux:**
```sh
./llama-bench -m /path/to/llama-2-7b.Q4_0.gguf -ngl 100 -fa 0,1
```

No graphics acceleration at all? Use `-ngl 0` to test the CPU.
It takes a few minutes. Copy **everything** it printed.

## 3. Prepare your result

Open the **[Add your result](https://accountdne.github.io/laptop-llm-bench/#add)** helper on the site,
paste the output, fill in your laptop details (model name, RAM type and speed), and press **Prepare my result**.
It tells you if anything is missing.

Where to find your RAM details on Windows: Task Manager → Performance → Memory shows
the speed (e.g. 3200 MT/s). The type (DDR4, LPDDR5…) is on your laptop's spec page.

## 4. Send it on GitHub

1. Sign in to GitHub (free account).
2. On the site, press **Send my result on GitHub**. GitHub opens with your result already filled in.
3. If GitHub asks, press **Fork this repository**. That makes your own copy to work in.
4. If the big text box is empty, click in it and press **Ctrl+V** (Mac: ⌘V). The site copied the text for you.
5. Press **Commit changes…**, then **Propose changes**.
6. Press **Create pull request**, then **Create pull request** once more.

**You're done when the page shows a green "Open" label.** Before that, your result hasn't been sent to us yet.

An automatic check then runs (for your first one, after the maintainer approves it). If it shows a red ✗,
click it to see what to fix. A maintainer merges your result after a quick look, and it appears on the site
a few minutes later.

## Rules

- Only results you ran yourself, on hardware you have.
- Don't edit the llama-bench output. The speeds are read straight from it.
- Same machine with a newer llama.cpp or driver? Send a new result; don't edit old ones.
- One pull request per machine is ideal.

## Other ways to help

- Fix a typo, improve this guide, or translate it.
- Improve the website (`index.html`, `app.js`, `style.css`) or the checks in `lib/rows.js`.
- Open an issue if something in the guide was confusing — that helps the next person.
