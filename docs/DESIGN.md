# Modern 5BX Tracker — Application Specification

## 1. Project Overview
Build a web-based tracker for a modernized, spine-safe, hip-mobility-focused version of the classic 5BX exercise program.
- **Tech Stack:** Open — reuse the user's existing website template, framework, styling, and local persistence patterns.
- **Total Session Duration:** 11 minutes (5 min mobility/strength + 6 min cardio).
- **Extensible Data Model:** Start with **3 Charts × 8 Levels (L1–L8)**, structured in JSON/data config so Chart 4+ can be added later without changing UI or logic.

---

## 2. Program Structure & Timers
Each daily session consists of 5 timed slots:
1. **Slot 1 — Hip Mobility & Balance** (`120s`)
2. **Slot 2 — Spine-Safe Core** (`60s`)
3. **Slot 3 — Glutes & Posterior Chain** (`60s`)
4. **Slot 4 — Upper Body Pushing** (`60s`)
5. **Slot 5 — Cardio Conditioning** (`360s`, optional/decoupled mode: `indoor` | `run` | `skip`)

Include a built-in **guided session timer** with:
- Countdown per slot, auto-transition (with optional audio/visual chime and 5s prep buffer between slots).
- Pause/resume, skip slot, and "Quick Log" mode (for logging reps directly without running the live timer).
- Expandable **plain-English exercise description & cues** directly on the active slot card so the user can check form mid-session.

---

## 3. Progression & Level-Unlock Rules
- **Slots 1–4 share a single active level** (e.g., `chartId: 1, level: 3`).
- **Slot 5 (Cardio) is independent** and never blocks progression on Slots 1–4.
- **Three non-blocking unlock triggers** for Slots 1–4:
  1. **Performance Target:** All 4 slots meet or exceed the level's target reps in a single logged session.
  2. **Consistency Unlock:** `7` consecutive calendar days logged at the current level **OR** `14` total sessions logged at the current level.
  3. **Manual Control:** User can manually advance or step back one level (or jump to any unlocked chart/level) at any time.
- **Opt-in Progression:** When an unlock trigger is met, display a non-intrusive banner ("Level Up Available") with **Advance Now** and **Stay at Current Level** actions. Never auto-advance without user confirmation.

---

## 4. Exercise Catalog & Target Reps (JSON Seed)

```json
{
  "charts": [
    {
      "chartId": 1,
      "name": "Foundation",
      "focus": "Hip hinge, single-leg balance, gentle core & posterior activation",
      "slots": {
        "1": {
          "name": "Hip Hinge to Reach + Single-Leg Balance",
          "shortName": "Hip hinge",
          "durationSec": 120,
          "description": "Stand tall, push hips straight back with a slight knee bend and flat back (like picking up a golf ball), reach smoothly toward shins/toes without bouncing, stand up, and hold one knee at hip height for 2 seconds. Alternate legs.",
          "targets": [6, 8, 10, 12, 14, 16, 18, 20]
        },
        "2": {
          "name": "Dead Bug",
          "shortName": "Dead bug",
          "durationSec": 60,
          "description": "Lie on your back, arms up, knees bent at 90°. Press lower back gently into the floor. Slowly lower opposite arm and leg toward the floor, then return. Alternate sides.",
          "targets": [6, 8, 10, 12, 14, 16, 18, 20]
        },
        "3": {
          "name": "Glute Bridge",
          "shortName": "Glute bridge",
          "durationSec": 60,
          "description": "Lie on your back, knees bent, feet flat. Squeeze glutes to lift hips into a straight line from shoulders to knees. Hold 1s at top, lower slowly.",
          "targets": [8, 10, 12, 14, 16, 18, 20, 22]
        },
        "4": {
          "name": "Incline or Knee Push-Up",
          "shortName": "Incline push-up",
          "durationSec": 60,
          "description": "Hands on a sturdy bench/counter (incline) or knees on floor. Keep body straight from head to hips/knees, lower chest with control, press up.",
          "targets": [6, 8, 10, 12, 14, 16, 18, 20]
        },
        "5": {
          "durationSec": 360,
          "modes": {
            "indoor": "Brisk march in place (swing arms, drive knees gently). Target: total steps or full 6 min.",
            "run": "Easy jog or run (track minutes / km).",
            "skip": "30s easy skip / 30s march intervals (track active minutes or skips)."
          }
        }
      }
    },
    {
      "chartId": 2,
      "name": "Control",
      "focus": "Deeper hip opening, anti-rotation stability & standard pushing",
      "slots": {
        "1": {
          "name": "World's Greatest Stretch (Simplified)",
          "shortName": "Lunge stretch",
          "durationSec": 120,
          "description": "Step one foot back into a gentle lunge (back knee resting on floor if needed). Place opposite hand beside front foot, reach the other arm to the ceiling twisting the upper back. Return, step forward, switch sides.",
          "targets": [4, 6, 8, 10, 12, 14, 16, 18]
        },
        "2": {
          "name": "McGill Curl-Up",
          "shortName": "Curl-up",
          "durationSec": 60,
          "description": "Lie on your back with one knee bent and the other straight. Slide hands flat under your lower back arch. Lift head and shoulders slightly (no neck pulling), hold 2–3s, lower. Switch bent leg halfway.",
          "targets": [5, 6, 7, 8, 9, 10, 11, 12]
        },
        "3": {
          "name": "Marching Glute Bridge",
          "shortName": "March bridge",
          "durationSec": 60,
          "description": "Lift into a glute bridge and stay up. Raise one foot a few inches off the floor, pause 1s, lower it, then switch sides. Keep hips high and level; if they sag, lower and reset. Each foot lift is one rep.",
          "targets": [6, 8, 10, 12, 14, 16, 18, 20]
        },
        "4": {
          "name": "Standard Push-Up",
          "shortName": "Push-up",
          "durationSec": 60,
          "description": "Full plank position, hands slightly wider than shoulders. Lower chest just above floor with core braced, press back up smoothly.",
          "targets": [6, 8, 10, 12, 14, 16, 18, 20]
        },
        "5": {
          "durationSec": 360,
          "modes": {
            "indoor": "Light jog in place; every 30s do 4 slow alternating step-back lunges or high-knee marches.",
            "run": "Steady moderate run (track minutes / km).",
            "skip": "45s skip / 15s march intervals (track active minutes or skips)."
          }
        }
      }
    },
    {
      "chartId": 3,
      "name": "Resilient",
      "focus": "Deep squat, Figure-4 hip stretch balance, single-leg power",
      "slots": {
        "1": {
          "name": "Deep Squat to Figure-4 Balance",
          "shortName": "Squat balance",
          "durationSec": 120,
          "description": "Lower into a comfortable deep squat (hold a doorframe lightly if needed), pause, stand up, and cross one ankle over the opposite knee for a 2s balance hold (mimics putting on shoes/socks). Alternate sides.",
          "targets": [4, 6, 8, 10, 12, 14, 16, 18]
        },
        "2": {
          "name": "Straight-Leg Dead Bug",
          "shortName": "Straight dead bug",
          "durationSec": 60,
          "description": "Lie on your back, arms up, knees bent at 90° in the air. Press lower back gently into the floor. Slowly reach one arm overhead while straightening the opposite leg to hover just above the floor. Hold 2s, breathing out, then return and switch sides. If your back lifts, keep the leg higher.",
          "targets": [5, 6, 7, 8, 9, 10, 11, 12]
        },
        "3": {
          "name": "Single-Leg Glute Bridge",
          "shortName": "1-leg bridge",
          "durationSec": 60,
          "description": "Set up like a glute bridge with one knee hugged lightly toward chest (or leg extended). Drive through grounded heel to lift hips level without twisting. Switch halfway.",
          "targets": [6, 8, 10, 12, 14, 16, 18, 20]
        },
        "4": {
          "name": "Hand-Release Push-Up",
          "shortName": "Release push-up",
          "durationSec": 60,
          "description": "Lower all the way to the floor in a strict push-up, briefly lift hands an inch off the floor to reset shoulders, then press back up as one rigid plank.",
          "targets": [6, 8, 10, 12, 14, 16, 18, 20]
        },
        "5": {
          "durationSec": 360,
          "modes": {
            "indoor": "High-knee jog in place; every 30s do 5 jumping jacks or seal jacks.",
            "run": "Progressive or brisk run (track minutes / km).",
            "skip": "Continuous skipping or 50s skip / 10s rest (track active minutes or skips)."
          }
        }
      }
    }
  ]
}
```
