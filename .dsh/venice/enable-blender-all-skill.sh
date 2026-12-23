#!/usr/bin/env bash
# Enable DSH skill loading inside the active "blender-all" agent preset.
# Appends a full preset-blender-all override (= the shipped preset config
# plus the two preset-level skill plugins: skill-filesystem and tool-skill) to
# the DSH profile patch file and backs it up. The dsh-skill registry itself
# lives in the host composition (dsh-base); adding it here causes a duplicate
# "skills" service error.
# DSH re-reads the profile patch live; open a NEW session to use the skill.
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
patch="${DSH_PROFILE_PATCH:-$HOME/.dsh/profiles/web/cordis.patch.yml}"
block="$here/blender-all-with-skill.patch.yml"

if [ ! -f "$patch" ]; then
  echo "Profile patch not found: $patch" >&2
  exit 1
fi

if grep -q '^- id: preset-blender-all' "$patch"; then
  echo "preset-blender-all override already present in $patch - nothing to do."
  exit 0
fi

backup="$patch.bak.$(date +%Y%m%d-%H%M%S)"
cp "$patch" "$backup"
printf '\n' >> "$patch"
cat "$block" >> "$patch"
echo "Backup: $backup"
echo "Appended preset-blender-all (+ skill-filesystem, tool-skill) to $patch"
echo "DSH reloads the profile patch automatically. Start a NEW session to pick up the skill."
echo "To roll back: cp '$backup' '$patch'"
