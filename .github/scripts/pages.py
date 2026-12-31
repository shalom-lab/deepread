"""Stage only the public files of the latest versioned DeepRead site."""

import re
import sys
from html.parser import HTMLParser
from pathlib import Path
from shutil import copyfile
from urllib.parse import urldefrag, urljoin

BASE = "https://shalom-lab.github.io/deepread/"
PAGES = {"index.html", "zh-CN/index.html", "en/article.html", "zh-CN/article.html"}
PUBLIC = PAGES | {".nojekyll", "app.js", "logo.svg", "style.css"}
PUBLIC.update(f"fonts/{name}" for name in (
    "dm-sans-latin-wght-normal.woff2", "newsreader-latin-standard-normal.woff2",
    "newsreader-latin-standard-italic.woff2", "noto-serif-sc-headings.woff2",
    "dm-sans-OFL.txt", "newsreader-OFL.txt", "noto-serif-sc-OFL.txt",
))
for lang in ("en", "zh-CN"):
    PUBLIC.update(f"{lang}/{name}" for name in (
        "captions.vtt", "demo.mp4", "preview.mp4", "narration.txt",
        "answer.png", "cover.png", "edit.png", "feature.png", "follow.png",
        "note.png", "organize.png", "pick.png", "pin.png", "portrait.png",
        "question.png", "reader.png", "result.png", "social.png", "start.png", "tag.png",
    ))


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids = set()
        self.links = []
        self.feed(path.read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            self.ids.add(attrs["id"])
        for key in ("href", "src", "data-src", "poster"):
            if attrs.get(key):
                self.links.append(attrs[key])
        if attrs.get("property") in ("og:image", "og:url") or attrs.get("name") == "twitter:image":
            self.links.append(attrs["content"])


def build(source, output):
    for name in PUBLIC:
        path = source / name
        if path.resolve() != source.resolve() / name or not path.is_file():
            raise SystemExit(f"Missing file or symlink: {path}")
        if name != ".nojekyll" and not path.stat().st_size:
            raise SystemExit(f"Empty file: {path}")

    pages = {name: Page(source / name) for name in PAGES}
    for name, page in pages.items():
        for link in page.links:
            url, fragment = urldefrag(urljoin(BASE + name, link))
            if link.startswith("https://") and not url.startswith(BASE):
                continue
            target = url.removeprefix(BASE)
            if url.endswith("/"):
                target += "index.html"
            if target not in PUBLIC or (fragment and target in pages and fragment not in pages[target].ids):
                raise SystemExit(f"Broken link in {name}: {link}")

    # Require a fresh directory so previous builds cannot leak other files.
    output.mkdir(parents=True)
    for name in PUBLIC:
        (output / name).parent.mkdir(exist_ok=True)
        copyfile(source / name, output / name)
    print(f"{source}: checked {len(pages)} pages, staged {len(PUBLIC)} files")


if __name__ == "__main__":
    sites = {
        tuple(map(int, path.parent.name[1:].split("."))): path
        for path in Path("launch-kit").glob("v*/site")
        if re.fullmatch(r"v\d+\.\d+\.\d+", path.parent.name) and path.is_dir()
    }
    if not sites:
        sys.exit("No versioned launch-kit site found")
    build(sites[max(sites)], Path(sys.argv[1]))
