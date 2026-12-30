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
5. **Slot 5 — Cardio Conditioning** (optional/decoupled mode: `indoor` | `row` | `run` | `skip`; an amount to reach within a time limit, `360s` except for the run)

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
          "modes": {
            "indoor": {
              "description": "Brisk march in place. Swing your arms and drive your knees gently. Count each time your left foot lands.",
              "targets": [300, 310, 320, 330, 340, 350, 360, 370],
              "limitsSec": [360, 360, 360, 360, 360, 360, 360, 360]
            },
            "row": {
              "description": "Steady rowing at about 20 to 22 strokes a minute. Push with your legs, lean back slightly, then pull to your ribs. Return in reverse: arms, body, legs. Keep your back straight and the resistance moderate.",
              "targets": [1000, 1025, 1050, 1075, 1100, 1125, 1150, 1175],
              "limitsSec": [360, 360, 360, 360, 360, 360, 360, 360]
            },
            "run": {
              "description": "Easy jog, walking when you need to.",
              "targets": [1.6, 1.6, 1.6, 1.6, 1.6, 1.6, 1.6, 1.6],
              "limitsSec": [840, 825, 810, 795, 780, 765, 750, 735]
            },
            "skip": {
              "description": "30s easy skipping, then 30s marching, for 6 minutes. Trips are fine; just start again.",
              "targets": null,
              "limitsSec": [360, 360, 360, 360, 360, 360, 360, 360]
            }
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
          "modes": {
            "indoor": {
              "description": "Light jog in place; every 30s do 4 slow alternating step-back lunges or high-knee marches. Count each time your left foot lands.",
              "targets": [380, 390, 400, 410, 420, 430, 440, 450],
              "limitsSec": [360, 360, 360, 360, 360, 360, 360, 360]
            },
            "row": {
              "description": "Firm, even rowing at 22 to 24 strokes a minute. Go faster by pushing harder with your legs, not by rushing the strokes. Take about twice as long to slide forward as to push back.",
              "targets": [1200, 1225, 1250, 1275, 1300, 1325, 1350, 1375],
              "limitsSec": [360, 360, 360, 360, 360, 360, 360, 360]
            },
            "run": {
              "description": "Steady run at a pace you can hold the whole way.",
              "targets": [1.6, 1.6, 1.6, 1.6, 1.6, 1.6, 1.6, 1.6],
              "limitsSec": [720, 705, 690, 675, 660, 645, 630, 615]
            },
            "skip": {
              "description": "45s skipping, then 15s marching, for 6 minutes.",
              "targets": null,
              "limitsSec": [360, 360, 360, 360, 360, 360, 360, 360]
            }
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
          "modes": {
            "indoor": {
              "description": "High-knee jog in place; every 30s do 5 jumping jacks or seal jacks. Count each time your left foot lands.",
              "targets": [460, 470, 480, 490, 500, 510, 520, 530],
              "limitsSec": [360, 360, 360, 360, 360, 360, 360, 360]
            },
            "row": {
              "description": "Hard rowing at 24 to 28 strokes a minute. Start slightly slower than your target pace, settle in, then push the last minute. Ease off if your back starts to round.",
              "targets": [1400, 1425, 1450, 1475, 1500, 1525, 1550, 1575],
              "limitsSec": [360, 360, 360, 360, 360, 360, 360, 360]
            },
            "run": {
              "description": "Brisk run. Start controlled and speed up towards the end.",
              "targets": [1.6, 1.6, 1.6, 1.6, 1.6, 1.6, 1.6, 1.6],
              "limitsSec": [600, 585, 570, 555, 540, 525, 510, 495]
            },
            "skip": {
              "description": "50s skipping, then 10s rest, for 6 minutes. Skip continuously if you can.",
              "targets": null,
              "limitsSec": [360, 360, 360, 360, 360, 360, 360, 360]
            }
          }
        }
      }
    }
  ]
}
```
