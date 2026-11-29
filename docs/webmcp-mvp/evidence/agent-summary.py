"""Summarises the webmcp-evals extension-agent report. All counts are computed here."""
import json, re, sys, collections
path = sys.argv[1] if len(sys.argv) > 1 else "agent-report.json"
rep = json.load(open(path))
cfg, res = rep["config"], rep["results"]
print(f"config: backend={cfg['backend']} runs={cfg['runs']} chrome={cfg['chromeChannel']} confirm={cfg['confirmPolicy']} headless={cfg['headless']}")
print(f"report totals: cases x runs = {res['testCount']}, steps pass={res['passCount']} fail={res['failCount']} error={res['errorCount']}")
runs = collections.defaultdict(list)
for e in res["results"]:
    runs[(e["test"]["name"], e["runIndex"])].append(e)
order = []
for e in res["results"]:
    if e["test"]["name"] not in order: order.append(e["test"]["name"])
for name in order:
    keys = sorted(k for k in runs if k[0] == name)
    ok = sum(all(x["outcome"] == "pass" for x in runs[k]) for k in keys)
    print(f"\n== {name}: {ok} of {len(keys)} runs passed every required call")
    for k in keys:
        traj = runs[k][-1]["trajectory"]
        calls = [(c.get("toolName") or c.get("functionName") or c.get("name"), c.get("input") or c.get("args") or c.get("arguments"))
                 for step in traj for c in (step.get("toolCalls") or [])]
        seq = " -> ".join(f"{n}({json.dumps(a, separators=(',', ':'))})" for n, a in calls)
        final = next((s.get("text") for s in reversed(traj) if s.get("text")), "")
        print(f"  run {k[1]}: {len(calls)} calls, {len(traj)} turns: {seq}")
        if name == "Count what is open":
            words = {"one": 1, "two": 2, "three": 3}
            nums = [int(n) if n.isdigit() else words[n] for n in re.findall(r"\b(\d+|one|two|three) (?:open |still open )?items?\b", final, re.I)]
            tool_count = next((x["response"]["result"]["count"] for x in runs[k] if x["response"].get("functionName") == "list_todos"), None)
            print(f"    answer: {final!r}")
            print(f"    count in answer: {nums} | count list_todos returned: {tool_count} | match: {nums == [tool_count]}")
tool_use = collections.Counter()
status_sent = collections.Counter()
for k, es in runs.items():
    for step in es[-1]["trajectory"]:
        for c in step.get("toolCalls") or []:
            n = c.get("toolName") or c.get("functionName") or c.get("name"); tool_use[n] += 1
            if n == "list_todos":
                a = c.get("input") or c.get("args") or c.get("arguments") or {}
                status_sent[a.get("status", "<none>")] += 1
print("\ncalls by tool, all runs:", dict(tool_use))
print("list_todos status sent:", dict(status_sent))
passed_all = sum(all(x["outcome"] == "pass" for x in es) for es in runs.values())
print(f"all cases: {passed_all} of {len(runs)} runs passed every required call")
def statuses(es):
    return [(c.get("input") or c.get("args") or c.get("arguments") or {}).get("status")
            for step in es[-1]["trajectory"] for c in (step.get("toolCalls") or [])
            if (c.get("toolName") or c.get("functionName") or c.get("name")) == "list_todos"]
only_all = sum(1 for es in runs.values() if statuses(es) and set(statuses(es)) == {"all"})
print(f"runs whose only list_todos filter was status all: {only_all} of {len(runs)}")
