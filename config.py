import os
from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env"))

# === API Keys ===
ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY", "")
DASHSCOPE_API_KEY = os.getenv("DASHSCOPE_API_KEY", "")
FISH_AUDIO_API_KEY = os.getenv("FISH_AUDIO_API_KEY", "")

# === Model Settings ===
SCRIPT_MODEL = "claude-opus-4-6"
SLIDE_DESIGN_MODEL = "claude-sonnet-4-6"
TTS_CLEAN_MODEL = "claude-haiku-4-5-20251001"

# === TTS Settings ===
TTS_ENGINE = "minimax"  # "minimax" | "fish_audio" | "edge_tts"
MINIMAX_VOICE_ID = os.getenv("MINIMAX_VOICE_ID", "")
MINIMAX_SPEED = float(os.getenv("MINIMAX_SPEED", "1.05"))
FISH_AUDIO_VOICE_ID = os.getenv("FISH_AUDIO_VOICE_ID", "")

# === Series Branding ===
SERIES_NAME = "拉小米带你学算法"
CONCEPT_SERIES_NAME = "拉小米带你学AI"
SERIES_INTRO_TEMPLATE = "欢迎来到拉小米带你学算法，五分钟手撕大厂面试题。今天我们讲，{keyword}。"
SERIES_INTRO_DURATION = 7  # seconds
HOOK_DURATION = 3  # seconds

# Hook templates by difficulty — {keyword} is injected from tags
HOOK_TEMPLATES = {
    "Easy": [
        "这道简单题，三分钟能搞定吗？",
        "别小看简单题，面试官最爱用它挖坑。",
        "简单题秒杀，关键在细节。",
    ],
    "Medium": [
        "大厂高频题，你能几分钟写出来？",
        "中等题，暴力能过，但面试官要的是最优解。",
        "这道题三轮面试都在考，大多数人卡在{keyword}。",
    ],
    "Hard": [
        "这道Hard题淘汰了百分之八十的人。",
        "Hard题别慌，拆开了其实就一个核心技巧。",
        "面试遇到Hard，这个套路救你一命。",
    ],
}


def get_hook_text(difficulty: str, keyword: str, problem_id: str) -> str:
    """Pick a hook template based on difficulty, rotate by problem ID."""
    import hashlib
    templates = HOOK_TEMPLATES.get(difficulty, HOOK_TEMPLATES["Medium"])
    idx = int(hashlib.md5(problem_id.encode()).hexdigest(), 16) % len(templates)
    return templates[idx].format(keyword=keyword)

TAG_CN_MAP = {
    "Array": "数组", "Hash Table": "哈希表", "Linked List": "链表",
    "Math": "数学", "Two Pointers": "双指针", "String": "字符串",
    "Binary Search": "二分查找", "Dynamic Programming": "动态规划",
    "Stack": "栈", "Queue": "队列", "Tree": "树", "Binary Tree": "二叉树",
    "Graph": "图", "Depth-First Search": "DFS", "Breadth-First Search": "BFS",
    "Greedy": "贪心", "Backtracking": "回溯", "Sliding Window": "滑动窗口",
    "Heap (Priority Queue)": "堆", "Sorting": "排序", "Recursion": "递归",
    "Bit Manipulation": "位运算", "Union Find": "并查集", "Prefix Sum": "前缀和",
    "Trie": "字典树", "Divide and Conquer": "分治", "Matrix": "矩阵",
    "Monotonic Stack": "单调栈", "Design": "设计", "Simulation": "模拟",
}


def get_episode_keyword(tags: list) -> str:
    for tag in tags:
        if tag in TAG_CN_MAP:
            return TAG_CN_MAP[tag]
    return tags[0] if tags else "算法"

# === Video Settings ===
VIDEO_FPS = 30
VIDEO_WIDTH = 1920
VIDEO_HEIGHT = 1080
TARGET_DURATION_MIN = 4  # minutes
TARGET_DURATION_MAX = 7  # minutes
TARGET_SCRIPT_CHARS = 2000  # ~6 min at 300 chars/min

# === Pipeline Settings ===
MAX_SLIDES = 12
MIN_SLIDES = 8
MAX_RETRIES = 3
TARGET_LANGUAGE = "zh"
CODE_LANGUAGE = "python"

# === Output Paths ===
PROJECT_ROOT = os.path.dirname(os.path.abspath(__file__))
RENDERING_DIR = os.path.join(PROJECT_ROOT, "rendering")

# Per-track + per-job output isolation:
#
#   algoVideo/
#   ├── algo/output/0004/{draft,audio,video}/      ← algo videos
#   ├── concept/output/rag/{draft,audio,video}/    ← concept videos
#   └── .current_job.json                          ← which track+slug is "active"
#
# DRAFT_DIR / AUDIO_DIR / VIDEO_DIR are computed dynamically from the
# .current_job.json marker, so callers can keep using `config.DRAFT_DIR`
# without knowing the track.

JOB_FILE = os.path.join(PROJECT_ROOT, ".current_job.json")
_LEGACY_OUTPUT_DIR = os.path.join(PROJECT_ROOT, "output")  # pre-refactor data


def get_current_job():
    """Return {'track': ..., 'slug': ...} or None if no job set."""
    import json
    if not os.path.exists(JOB_FILE):
        return None
    try:
        with open(JOB_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except (ValueError, OSError):
        return None


def set_current_job(track: str, slug: str):
    """Mark which (track, slug) the pipeline is currently operating on."""
    import json
    payload = {"track": track, "slug": slug}
    with open(JOB_FILE, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False)


def _job_subdir(name: str) -> str:
    """Compute the absolute path for a per-job subdir ('draft'/'audio'/'video').

    New layout: <PROJECT_ROOT>/<track>/output/<slug>/<draft|audio|video>/
    Legacy fallback: if no job is set AND old output/<draft|audio|video>/ exists,
    return that so any half-finished pre-refactor work is still reachable.
    """
    job = get_current_job()
    if job is None:
        legacy = os.path.join(_LEGACY_OUTPUT_DIR, name)
        if os.path.exists(legacy):
            return legacy
        # Otherwise, a neutral default that callers' ensure_dirs() can create.
        return os.path.join(_LEGACY_OUTPUT_DIR, name)
    return os.path.join(PROJECT_ROOT, job["track"], "output", job["slug"], name)


def __getattr__(name: str):
    """PEP 562 module-level fallback. Lets `config.DRAFT_DIR` etc be
    computed lazily based on the current job, without changing any call
    sites that already use `config.DRAFT_DIR`."""
    if name == "DRAFT_DIR":
        return _job_subdir("draft")
    if name == "AUDIO_DIR":
        return _job_subdir("audio")
    if name == "VIDEO_DIR":
        return _job_subdir("video")
    if name == "OUTPUT_DIR":
        # Legacy callers may still reference this — return the track-aware
        # base path (or legacy dir if no job is set).
        job = get_current_job()
        if job is None:
            return _LEGACY_OUTPUT_DIR
        return os.path.join(PROJECT_ROOT, job["track"], "output", job["slug"])
    raise AttributeError(f"module 'config' has no attribute {name!r}")
