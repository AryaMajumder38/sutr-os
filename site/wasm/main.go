//go:build js && wasm

// Exposes sutr-os's own message reader and policy engine to the
// browser. Nothing here re-implements the rules: every
// function below only converts JSON and calls the same packages the worker runs.
package main

import (
	"context"
	"encoding/json"
	"math"
	"syscall/js"

	"github.com/AryaMajumder38/sutr-os/internal/domain"
	"github.com/AryaMajumder38/sutr-os/internal/llm"
	"github.com/AryaMajumder38/sutr-os/internal/policy"
	"github.com/AryaMajumder38/sutr-os/internal/tools"
)

func expose(name string, fn func(arg string) (any, error)) {
	js.Global().Set(name, js.FuncOf(func(_ js.Value, args []js.Value) any {
		out, err := fn(args[0].String())
		if err != nil {
			out = map[string]string{"error": err.Error()}
		}
		b, _ := json.Marshal(out)
		return string(b)
	}))
}

func main() {
	engine, catalog := policy.Engine{}, tools.Catalog()

	// sutrRead(text) -> llm.Extraction from the offline Hinglish reader.
	expose("sutrRead", func(text string) (any, error) {
		return llm.RuleExtractor{}.Extract(context.Background(), text)
	})

	// sutrJudge(json) -> policy.Verdict for one proposed tool call.
	expose("sutrJudge", func(arg string) (any, error) {
		var in struct {
			policy.Request
			ToolName string `json:"tool"`
		}
		if err := json.Unmarshal([]byte(arg), &in); err != nil {
			return nil, err
		}
		in.Request.Tool = catalog[in.ToolName].Meta
		in.Request.TenantPolicy = domain.DefaultPolicy()
		if m, ok := in.Args["meters"].(float64); ok && in.ToolName == "raise_purchase_order" {
			// Same estimate as tools.Executor.Evaluate.
			in.EstimatedSpend = int64(math.Round(m * float64(in.TenantPolicy.FabricCostPaisePerMeter)))
		}
		return engine.Evaluate(in.Request), nil
	})

	js.Global().Call("dispatchEvent", js.Global().Get("Event").New("sutr-ready"))
	select {}
}
