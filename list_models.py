import json
import os
import urllib.error
import urllib.request


def list_gemini_models(api_key: str, page_size: int = 100) -> None:
    page_token = None
    total = 0

    while True:
        url = f"https://generativelanguage.googleapis.com/v1beta/models?pageSize={page_size}"
        if page_token:
            url += f"&pageToken={page_token}"

        req = urllib.request.Request(
            url,
            headers={"x-goog-api-key": api_key},
            method="GET",
        )

        try:
            with urllib.request.urlopen(req, timeout=30) as resp:
                data = json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            body = e.read().decode("utf-8", errors="replace")
            raise RuntimeError(f"HTTP {e.code} from Gemini API: {body}") from e

        models = data.get("models", [])
        for m in models:
            total += 1
            name = m.get("name", "")
            display_name = m.get("displayName", "")
            methods = ", ".join(m.get("supportedGenerationMethods", []))
            in_tok = m.get("inputTokenLimit", "?")
            out_tok = m.get("outputTokenLimit", "?")
            print(f"{total:>3}. {name} | {display_name} | in={in_tok}, out={out_tok} | [{methods}]")

        page_token = data.get("nextPageToken")
        if not page_token:
            break

    print(f"\nTotal models listed: {total}")


if __name__ == "__main__":
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        raise SystemExit("Error: GEMINI_API_KEY environment variable is not set.")
    list_gemini_models(api_key)