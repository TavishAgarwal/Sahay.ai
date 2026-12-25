import asyncio
import base64
import json
import os
import subprocess
import time
import urllib.request
import websockets
import asyncpg
from datetime import datetime, UTC, timedelta
from dotenv import load_dotenv

load_dotenv("/Users/tavishagarwal/Desktop/Sahay-ai/.env")

SCREENSHOTS_DIR = "/Users/tavishagarwal/Desktop/Sahay-ai/docs/screenshots"
os.makedirs(SCREENSHOTS_DIR, exist_ok=True)

CHROME_BIN = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

async def send_cdp(ws, method, params=None, msg_id=[0]):
    msg_id[0] += 1
    req = {"id": msg_id[0], "method": method, "params": params or {}}
    await ws.send(json.dumps(req))
    while True:
        resp_raw = await ws.recv()
        resp = json.loads(resp_raw)
        if resp.get("id") == req["id"]:
            return resp.get("result", {})

async def setup_learner_and_items():
    onb_data = json.dumps({
        "display_name": "Aarav",
        "date_of_birth": "2002-05-14",
        "target_language": "English"
    }).encode("utf-8")
    req = urllib.request.Request(
        "http://localhost:8000/api/compliance/onboarding",
        data=onb_data,
        headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(req) as resp:
        profile = json.loads(resp.read())
        learner_id = profile["learner_id"]
        session_token = profile["session_token"]
        print(f"Onboarded learner: {learner_id}")

    db_url = os.environ.get("DATABASE_URL")
    conn = await asyncpg.connect(db_url)
    try:
        await conn.execute("DELETE FROM practice_reviews WHERE learner_id = $1", learner_id)
        await conn.execute("DELETE FROM practice_items WHERE learner_id = $1", learner_id)

        now = datetime.now(UTC)
        past_due = now - timedelta(hours=2)
        future_due = now + timedelta(days=2)

        items = [
            ("grammar", "I am going to office yesterday.", "I went to the office yesterday.", "Use simple past tense (went) for events that happened yesterday, and include the article \"the\".", 1, 4.8, 2.4, past_due, 2),
            ("vocab", "He gave me a very good advice.", "He gave me some very good advice.", "“Advice” is an uncountable noun in English; say “some advice” or “a piece of advice” rather than “an advice”.", 2, 3.2, 5.1, past_due, 3),
            ("pronunciation", "I want to discus about the project.", "I want to discuss the project.", "“Discuss” is a transitive verb in English; it takes a direct object directly without the preposition “about”.", 1, 5.1, 1.8, past_due, 1),
            ("grammar", "She don't know the answer.", "She doesn't know the answer.", "Third-person singular subjects (she, he, it) take “does not / doesn't” instead of “don't”.", 2, 2.9, 7.5, future_due, 4),
            ("vocab", "I took a coffee with my colleague.", "I had coffee with my colleague.", "In English, we commonly say “have coffee” or “grab coffee” rather than “take coffee”.", 2, 3.5, 6.2, future_due, 3),
        ]

        for err_type, orig, corr, expl, state, diff, stab, due, count in items:
            await conn.execute("""
                INSERT INTO practice_items 
                (learner_id, session_id, error_type, original_text, correct_answer, explanation, fsrs_state, difficulty, stability, last_review, due_date, review_count)
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
            """, learner_id, "session-demo-01", err_type, orig, corr, expl, state, diff, stab, now - timedelta(days=1), due, count)

        print("Seeded practice items into DB successfully!")
    finally:
        await conn.close()

    return learner_id, session_token

async def capture_single(url, output_path, session_token, eval_js=None, width=1440, height=920):
    proc = subprocess.Popen([
        CHROME_BIN,
        "--headless=new",
        "--remote-debugging-port=9222",
        "--disable-gpu",
        f"--window-size={width},{height}",
        "about:blank"
    ])
    time.sleep(1.2)
    try:
        res = urllib.request.urlopen("http://127.0.0.1:9222/json")
        tabs = json.loads(res.read())
        page_tab = next(t for t in tabs if t.get("type") == "page")
        ws_url = page_tab["webSocketDebuggerUrl"]

        async with websockets.connect(ws_url) as ws:
            await send_cdp(ws, "Page.enable")
            await send_cdp(ws, "Network.enable")
            await send_cdp(ws, "Emulation.setDeviceMetricsOverride", {
                "width": width,
                "height": height,
                "deviceScaleFactor": 2,
                "mobile": False
            })

            for domain_url in ["http://localhost:3040", "http://localhost:8000"]:
                await send_cdp(ws, "Network.setCookie", {
                    "name": "sahay_session",
                    "value": session_token,
                    "url": domain_url,
                    "httpOnly": True,
                    "sameSite": "Lax"
                })

            print(f"Navigating to {url}...")
            await send_cdp(ws, "Page.navigate", {"url": url})
            
            # Wait for content
            for _ in range(25):
                await asyncio.sleep(0.2)
                res = await send_cdp(ws, "Runtime.evaluate", {"expression": "document.body ? document.body.innerText : ''"})
                txt = res.get("value", "")
                if "Loading your" not in txt and len(txt.strip()) > 30:
                    break

            await asyncio.sleep(0.8)

            if eval_js:
                print(f"Executing JS for {output_path}...")
                await send_cdp(ws, "Runtime.evaluate", {"expression": eval_js, "awaitPromise": True})
                await asyncio.sleep(0.8)

            screenshot_res = await send_cdp(ws, "Page.captureScreenshot", {"format": "png"})
            data = base64.b64decode(screenshot_res["data"])
            with open(output_path, "wb") as f:
                f.write(data)
            print(f"Saved {output_path} ({len(data)} bytes)")
    finally:
        proc.terminate()
        time.sleep(0.5)

async def main():
    learner_id, session_token = await setup_learner_and_items()

    # 1. Landing Page
    await capture_single(
        "http://localhost:3040/",
        f"{SCREENSHOTS_DIR}/01_landing_home.png",
        session_token
    )

    # 2. Onboarding Gate Modal
    await capture_single(
        "http://localhost:3040/",
        f"{SCREENSHOTS_DIR}/01_onboarding_gate.png",
        session_token,
        eval_js="""
            (() => {
                const buttons = Array.from(document.querySelectorAll('button'));
                const startBtn = buttons.find(b => b.textContent.includes('Start practicing'));
                if (startBtn) startBtn.click();
            })()
        """
    )

    # 3. Dashboard
    await capture_single(
        "http://localhost:3040/dashboard",
        f"{SCREENSHOTS_DIR}/02_dashboard.png",
        session_token
    )

    # 4. Conversation Screen (Main)
    await capture_single(
        "http://localhost:3040/conversation",
        f"{SCREENSHOTS_DIR}/03_conversation_main.png",
        session_token
    )

    # 5. Conversation Screen (Settings & Judge Expanded)
    await capture_single(
        "http://localhost:3040/conversation",
        f"{SCREENSHOTS_DIR}/03_conversation_settings.png",
        session_token,
        eval_js="""
            (() => {
                const buttons = Array.from(document.querySelectorAll('button'));
                const prefBtn = buttons.find(b => b.textContent.includes('Learning preferences'));
                if (prefBtn) prefBtn.click();
                const judgeBtn = buttons.find(b => b.textContent.includes('Judge'));
                if (judgeBtn) judgeBtn.click();
            })()
        """
    )

    # 6. Practice Screen
    await capture_single(
        "http://localhost:3040/practice",
        f"{SCREENSHOTS_DIR}/04_practice.png",
        session_token
    )

    # 7. Parent Info Screen
    await capture_single(
        "http://localhost:3040/parent-info",
        f"{SCREENSHOTS_DIR}/05_parent_info.png",
        session_token
    )

    print("All screenshots successfully captured!")

if __name__ == "__main__":
    asyncio.run(main())
