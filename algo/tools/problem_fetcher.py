"""Fetch algorithm problems from LeetCode via its public GraphQL API."""

import json
import urllib.request
import urllib.error

LEETCODE_GRAPHQL = "https://leetcode.com/graphql"
LEETCODE_CN_GRAPHQL = "https://leetcode.cn/graphql"

NEETCODE_150 = [
    217, 242, 1, 49, 347, 238, 36, 271, 128,  # Arrays & Hashing
    125, 167, 15, 11, 42,  # Two Pointers
    20, 155, 150, 22, 739, 853, 84,  # Stack
    33, 153, 4, 74, 875, 981,  # Binary Search
    206, 21, 143, 19, 138, 2, 141, 23, 25,  # Linked List
    226, 104, 543, 110, 100, 572, 235, 102, 199,
    1448, 98, 230, 124, 297,  # Trees
    208, 211, 212,  # Tries
    703, 1046, 973, 621, 355, 295,  # Heap / Priority Queue
    78, 39, 46, 90, 40, 79, 131, 17, 51,  # Backtracking
    200, 133, 695, 417, 130, 994, 286, 207, 210,
    684, 323, 127,  # Graphs
    53, 55, 45, 134, 846, 763,  # Greedy
    70, 198, 213, 5, 647, 91, 322, 152, 139, 300,
    416, 1143, 72, 97, 329, 115, 312,  # 1-D DP
    62, 1035, 309, 518, 494,  # 2-D DP
    57, 56, 435, 252, 253, 1851,  # Intervals
    48, 54, 73,  # Math & Geometry
    136, 191, 338, 190, 268, 371, 7, 43,  # Bit Manipulation
]


def fetch_problem(slug: str, use_cn: bool = False) -> dict:
    """
    Fetch a single problem by its titleSlug.
    Returns {title, title_slug, difficulty, tags, description, code_snippets}.
    """
    url = LEETCODE_CN_GRAPHQL if use_cn else LEETCODE_GRAPHQL
    query = """
    query questionData($titleSlug: String!) {
        question(titleSlug: $titleSlug) {
            questionId
            title
            titleSlug
            difficulty
            content
            topicTags { name slug }
            codeSnippets { lang langSlug code }
        }
    }
    """
    payload = json.dumps({
        "query": query,
        "variables": {"titleSlug": slug},
    }).encode("utf-8")

    req = urllib.request.Request(
        url,
        data=payload,
        headers={
            "Content-Type": "application/json",
            "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
            "Referer": "https://leetcode.com",
            "Origin": "https://leetcode.com",
        },
    )

    with urllib.request.urlopen(req, timeout=15) as resp:
        data = json.loads(resp.read().decode())

    q = data["data"]["question"]
    python_code = ""
    for snippet in (q.get("codeSnippets") or []):
        if snippet["langSlug"] == "python3":
            python_code = snippet["code"]
            break

    return {
        "id": q["questionId"],
        "title": q["title"],
        "title_slug": q["titleSlug"],
        "difficulty": q["difficulty"],
        "tags": [t["name"] for t in (q.get("topicTags") or [])],
        "description": _strip_html(q.get("content") or ""),
        "code_template": python_code,
    }


def fetch_problem_by_id(problem_id: int, use_cn: bool = False) -> dict:
    """Fetch a problem by its numeric ID. Resolves slug via the problems API."""
    url = f"https://leetcode.com/api/problems/all/"
    req = urllib.request.Request(url, headers={
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
    })

    with urllib.request.urlopen(req, timeout=30) as resp:
        data = json.loads(resp.read().decode())

    for item in data.get("stat_status_pairs", []):
        if item["stat"]["frontend_question_id"] == problem_id:
            slug = item["stat"]["question__title_slug"]
            return fetch_problem(slug, use_cn=use_cn)

    raise ValueError(f"Problem #{problem_id} not found")


def _strip_html(html: str) -> str:
    """Minimal HTML tag stripping."""
    import re
    text = re.sub(r"<[^>]+>", "", html)
    text = text.replace("&nbsp;", " ")
    text = text.replace("&lt;", "<")
    text = text.replace("&gt;", ">")
    text = text.replace("&amp;", "&")
    text = text.replace("&quot;", '"')
    text = text.replace("&#39;", "'")
    lines = [line.strip() for line in text.split("\n") if line.strip()]
    return "\n".join(lines)


def get_neetcode_150() -> list[int]:
    """Return the NeetCode 150 problem ID list."""
    return NEETCODE_150.copy()
