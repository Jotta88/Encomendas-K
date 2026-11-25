#!/bin/bash
API_KEY=$GEMINI_API_KEY

B64=$(curl -s "https://i.ibb.co/FLpSV2d4/Prancheta-11-2x-1.png" | base64 -w 0)

cat << JSON > payload.json
{
  "contents": [
    {
      "parts": [
        {"text": "Read the menu item names, descriptions, options, and prices from this image."},
        {
          "inline_data": {
            "mime_type": "image/png",
            "data": "$B64"
          }
        }
      ]
    }
  ]
}
JSON

curl -s -X POST "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro:generateContent?key=${API_KEY}" -H "Content-Type: application/json" -d @payload.json
