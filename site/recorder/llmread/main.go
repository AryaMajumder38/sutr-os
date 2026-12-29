// Compares the offline reader with the hosted model on messages that trip the offline one.
package main

import (
	"context"
	"encoding/json"
	"fmt"
	"os"
	"strings"
	"sync"
	"time"

	"github.com/AryaMajumder38/sutr-os/internal/llm"
)

func main() {
	key, err := os.ReadFile(os.Args[1])
	if err != nil {
		panic(err)
	}
	model := &llm.OpenAICompatible{BaseURL: "https://generativelanguage.googleapis.com/v1beta/openai", APIKey: strings.TrimSpace(string(key)), Model: os.Args[2]}
	texts := []string{
		"Maa Tara Dyeing: lot M0057 ka 80 m kapda abhi wapas nahi bheja hai",
		"Maa Tara Dyeing: lot M0061 ka 1,106 m kapda dye hoke wapas bhej diya",
		"Rafiq ne M0052 ke pachaas kurte wapas diye",
		"Nasreen: M0055 wapas bhej diya, 92 ke aas paas",
	}
	out := make([]map[string]any, len(texts))
	var wg sync.WaitGroup
	for i, t := range texts {
		wg.Add(1)
		go func() {
			defer wg.Done()
			ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
			defer cancel()
			rules, _ := llm.RuleExtractor{}.Extract(ctx, t)
			row := map[string]any{"text": t, "rules": rules}
			if e, err := model.Extract(ctx, t); err != nil {
				row["model_error"] = err.Error()
			} else {
				row["model"] = e
			}
			out[i] = row
		}()
	}
	wg.Wait()
	b, _ := json.MarshalIndent(out, "", " ")
	fmt.Println(string(b))
}
