# -*- coding: utf-8 -*-
"""
استخراج مقاطع وصور "إخفاء الهاتف / إخراجه" من مجموعة Charades.

المتطلبات: Python 3.8+ وبرنامج ffmpeg (ويندوز: winget install ffmpeg)
التشغيل:
  python extract_phone_clips.py --videos Charades_v1_480 --ann Charades --out phone_dataset
خيارات:
  --max-sec 4      الحركات السريعة فقط (4 ثوانٍ أو أقل)
  --limit 300      أقصى عدد مقاطع لكل فئة
  --frames 5       عدد الصور من كل مقطع
"""
import argparse, csv, random, shutil, subprocess, sys
from pathlib import Path

CLASSES = {
    "c017": "put_phone",        # وضع الهاتف في مكان ما (الأقرب للإخفاء)
    "c018": "take_phone",       # أخذ الهاتف من مكان ما
    "c016": "use_phone",        # استعمال الهاتف
    "c028": "neg_put_book",     # أمثلة سلبية: حركة مشابهة بلا هاتف
    "c009": "neg_put_object",
}
PHONE = {"c015", "c016", "c017", "c018", "c019"}

def run(cmd):
    return subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE).returncode == 0

def read_rows(ann):
    for split in ("train", "test"):
        f = next(iter(sorted(Path(ann).rglob(f"Charades_v1_{split}.csv"))), None)
        if f is None:
            sys.exit(f"لم أجد Charades_v1_{split}.csv داخل {ann}")
        with open(f, encoding="utf-8", newline="") as fh:
            for r in csv.DictReader(fh):
                yield split, r

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--videos", required=True); p.add_argument("--ann", required=True)
    p.add_argument("--out", default="phone_dataset")
    p.add_argument("--max-sec", type=float, default=0)
    p.add_argument("--limit", type=int, default=300)
    p.add_argument("--frames", type=int, default=5)
    p.add_argument("--pad", type=float, default=0.5)
    a = p.parse_args()
    if not shutil.which("ffmpeg"):
        sys.exit("ffmpeg غير مثبت. ويندوز: winget install ffmpeg")

    found = {c: [] for c in CLASSES}
    for split, r in read_rows(a.ann):
        acts = []
        for x in filter(None, (r.get("actions") or "").split(";")):
            c, s, e = x.split()
            acts.append((c, float(s), float(e)))
        for c, s, e in acts:
            if c not in CLASSES or e <= s or (a.max_sec and e - s > a.max_sec):
                continue
            # المثال السلبي يُستبعد إن تداخل مع أي حركة هاتف
            if CLASSES[c].startswith("neg") and any(
                    k in PHONE and ks < e + a.pad and ke > s - a.pad for k, ks, ke in acts):
                continue
            found[c].append((split, r["id"], r.get("subject", ""), s, e))

    out, vids = Path(a.out), Path(a.videos)
    rows, missing = [], set()
    random.seed(0)
    for c, items in found.items():
        name, done = CLASSES[c], 0
        random.shuffle(items)
        for split, vid, subj, s, e in items:
            if done >= a.limit:
                break
            src = vids / f"{vid}.mp4"
            if not src.exists():
                missing.add(vid); continue
            st = max(0, s - a.pad); dur = e + a.pad - st
            clip = out / "clips" / split / name / f"{vid}_{int(s*100):05d}.mp4"
            imgs = out / "frames" / split / name
            clip.parent.mkdir(parents=True, exist_ok=True); imgs.mkdir(parents=True, exist_ok=True)
            ok = run(["ffmpeg", "-y", "-ss", f"{st:.2f}", "-i", str(src), "-t", f"{dur:.2f}",
                      "-an", "-c:v", "libx264", "-crf", "20", str(clip)])
            if not ok or not clip.exists():
                continue
            n = 0
            for i in range(a.frames):
                t = s + (e - s) * (i + .5) / a.frames
                jpg = imgs / f"{clip.stem}_{i+1}.jpg"
                run(["ffmpeg", "-y", "-ss", f"{t:.2f}", "-i", str(src), "-frames:v", "1", "-q:v", "2", str(jpg)])
                n += jpg.exists()
            done += 1
            rows.append([len(rows)+1, split, name, vid, subj, s, e, round(e-s, 2), n, clip.relative_to(out).as_posix()])
        print(f"{name}: وُجد {len(items)}، استُخرج {done}")
    out.mkdir(parents=True, exist_ok=True)
    with open(out / "index.csv", "w", encoding="utf-8-sig", newline="") as fh:
        w = csv.writer(fh)
        w.writerow(["no", "split", "class", "video_id", "subject", "start", "end", "seconds", "images", "clip"])
        w.writerows(rows)
    print(f"المجموع: {len(rows)} مقطعاً و{sum(r[8] for r in rows)} صورة. فيديوهات غير موجودة: {len(missing)}")

if __name__ == "__main__":
    main()
