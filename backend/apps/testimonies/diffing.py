"""Line diff for a member's edits to a testimony.

The admin console shows the edit the way GitHub shows a patch: whole lines in
a list, removed lines in red with their old line number, added lines in green
with their new line number.
"""

import difflib

SEGMENT_SAME = "same"
SEGMENT_ADDED = "added"
SEGMENT_REMOVED = "removed"


def _lines(text: str) -> list[str]:
    return (text or "").splitlines()


def line_diff(old: str, new: str) -> list[dict]:
    """Return rows of ``{type, text, old_line, new_line}``.

    ``type`` is ``same``, ``added`` or ``removed``. A removed row has the old
    line number and ``new_line`` set to ``None``; an added row is the other
    way around. Unchanged lines keep both numbers.
    """
    old_lines = _lines(old)
    new_lines = _lines(new)
    matcher = difflib.SequenceMatcher(a=old_lines, b=new_lines, autojunk=False)

    rows: list[dict] = []
    for tag, i1, i2, j1, j2 in matcher.get_opcodes():
        if tag == "equal":
            for offset in range(i2 - i1):
                rows.append(
                    {
                        "type": SEGMENT_SAME,
                        "text": old_lines[i1 + offset],
                        "old_line": i1 + offset + 1,
                        "new_line": j1 + offset + 1,
                    }
                )
            continue

        # Removed lines come first, then added lines, like a code patch.
        for index in range(i1, i2):
            rows.append(
                {
                    "type": SEGMENT_REMOVED,
                    "text": old_lines[index],
                    "old_line": index + 1,
                    "new_line": None,
                }
            )
        for index in range(j1, j2):
            rows.append(
                {
                    "type": SEGMENT_ADDED,
                    "text": new_lines[index],
                    "old_line": None,
                    "new_line": index + 1,
                }
            )

    return rows
