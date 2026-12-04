#!/bin/sh
# Flags component styles that hard-code a font size, spacing or corner radius instead of a design token,
# and any !important. Scans the given files, or every component style under src/.
# src/ui/app.css defines the tokens and is exempt.
set -eu

if [ "$#" -eq 0 ]; then
  set -- $(find src \( -name '*.svelte' -o -name '*.css' \) ! -path src/ui/app.css | sort)
fi

awk '
  function append(text) {
    if (buffer !~ /[^ \t]/ && text ~ /[^ \t]/) start = FNR
    buffer = buffer " " text
  }

  function check(   declaration, value, hardCoded) {
    declaration = buffer
    buffer = ""
    gsub(/[ \t]+/, " ", declaration)
    sub(/^ /, "", declaration)
    sub(/ $/, "", declaration)

    hardCoded = 0
    if (declaration ~ /^(font-size|gap|row-gap|column-gap|padding[a-z-]*|margin[a-z-]*|border[a-z-]*radius) ?:/) {
      value = declaration
      sub(/^[^:]*:/, "", value)
      gsub(/--[A-Za-z0-9_-]+/, "", value)
      hardCoded = value ~ /[0-9.]*[1-9][0-9.]*[A-Za-z%]+/
    }
    if (hardCoded || declaration ~ /!important/) {
      print FILENAME ":" start ": " declaration
      failed = 1
    }
  }

  FNR == 1 {
    inStyle = FILENAME !~ /\.svelte$/
    buffer = ""
  }
  /<style/ { inStyle = 1; next }
  /<\/style>/ { inStyle = 0; buffer = ""; next }
  !inStyle { next }
  {
    text = $0
    while (match(text, /[{};]/)) {
      append(substr(text, 1, RSTART - 1))
      if (substr(text, RSTART, 1) == "{") buffer = ""
      else check()
      text = substr(text, RSTART + 1)
    }
    append(text)
  }
  END { exit failed }
' "$@"
