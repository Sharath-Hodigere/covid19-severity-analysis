import argparse
from pathlib import Path
from typing import Optional, List, Tuple
import csv
from hashlib import sha256

EXPECTED_HASH = "c23659bcfa9811af578189dddf3755daa8f16368dee4e617b682ca808ef055a8"
SALT = "2d8134e3444ab452c3ffb5020de3b8e0"


def load_mouse_csv(csv_path: Path) -> List[Tuple[float, float]]:
    if not csv_path.exists():
        raise FileNotFoundError(f"CSV not found: {csv_path}")

    positions: List[Tuple[float, float]] = []
    pos_x = 0.0
    pos_y = 0.0

    with csv_path.open(newline='') as f:
        reader = csv.DictReader(f)
        # Important per instructions: ignore/zero velocity_y on import
        for row in reader:
            try:
                dx = float(row.get('velocity_x', '0') or 0)
            except ValueError:
                dx = 0.0
            # velocity_y forced to zero
            dy = 0.0

            pos_x += dx
            pos_y += dy
            positions.append((pos_x, pos_y))

    return positions


def normalise(points: List[Tuple[float, float]]) -> List[Tuple[float, float]]:
    if not points:
        return []
    xs = [p[0] for p in points]
    ys = [i for i, _ in enumerate(points)]  # time index as vertical axis

    min_x, max_x = min(xs), max(xs)
    min_y, max_y = 0, len(points) - 1

    span_x = (max_x - min_x) or 1.0
    span_y = (max_y - min_y) or 1.0

    norm = [((x - min_x) / span_x, (i - min_y) / span_y) for i, x in enumerate(xs)]
    return norm


def write_svg(points: List[Tuple[float, float]], out_path: Path, width: int = 800, height: int = 2000) -> None:
    if not points:
        out_path.write_text("<svg xmlns='http://www.w3.org/2000/svg'></svg>")
        return

    norm = normalise(points)

    # Flip Y so time flows top->bottom
    pts = [(x * width, (y * height)) for x, y in norm]

    # Build polyline points string
    pts_str = " ".join(f"{x:.2f},{y:.2f}" for x, y in pts)

    svg = f"""
<svg xmlns='http://www.w3.org/2000/svg' width='{width}' height='{height}' viewBox='0 0 {width} {height}'>
  <rect x='0' y='0' width='{width}' height='{height}' fill='white'/>
  <polyline fill='none' stroke='black' stroke-width='1' points='{pts_str}'/>
</svg>
""".strip()

    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(svg)


def write_ascii_preview(points: List[Tuple[float, float]], out_path: Path, cols: int = 120, rows: int = 60) -> None:
    if not points:
        out_path.write_text("")
        return

    norm = normalise(points)
    canvas = [[" "] * cols for _ in range(rows)]

    for x, y in norm:
        cx = min(cols - 1, max(0, int(x * (cols - 1))))
        cy = min(rows - 1, max(0, int(y * (rows - 1))))
        canvas[cy][cx] = "#"

    lines = ["".join(row) for row in canvas]
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text("\n".join(lines))


def check_answer(candidate: str) -> bool:
    candidate = candidate.strip().upper()
    actual = sha256((candidate + SALT).encode()).hexdigest()
    print(f"expected: {EXPECTED_HASH} == actual: {actual} : {EXPECTED_HASH == actual}")
    return EXPECTED_HASH == actual


def main(csv_path: Path, out_dir: Path, guess: Optional[str]) -> None:
    positions = load_mouse_csv(csv_path)
    svg_path = out_dir / 'trace.svg'
    ascii_path = out_dir / 'preview.txt'

    write_svg(positions, svg_path)
    write_ascii_preview(positions, ascii_path)

    print(f"Saved: {svg_path}")
    print(f"Saved: {ascii_path}")

    if guess is not None:
        ok = check_answer(guess)
        if not ok:
            exit(1)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Neuralink Implant Challenge solver (stdlib): reconstruct and visualize from mouse_velocities.csv")
    parser.add_argument("--csv", type=Path, default=Path("/workspace/mouse_velocities.csv"), help="Path to mouse_velocities.csv")
    parser.add_argument("--out", type=Path, default=Path("/workspace/output"), help="Directory to write outputs")
    parser.add_argument("--guess", type=str, default=None, help="Your uppercase guess for the decoded string; will be verified")
    args = parser.parse_args()

    main(args.csv, args.out, args.guess)