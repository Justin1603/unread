// Fictional demonstration data; no user records or protected book quotes.
export const fixture = {
  period: "2026-11",
  sessions: [
    {id:"s1", day:"2026-11-02", minutes:15, bucket:"morning", book:"Small Steps (fictional)"},
    {id:"s2", day:"2026-11-04", minutes:20, bucket:"morning", book:"Small Steps (fictional)"},
    {id:"s3", day:"2026-11-06", minutes:30, bucket:"morning", book:"Attention (fictional)"},
    {id:"s4", day:"2026-11-09", minutes:15, bucket:"evening", book:"Attention (fictional)"},
    {id:"s5", day:"2026-11-11", minutes:25, bucket:"morning", book:"A Quiet Morning (fictional)"},
    {id:"s6", day:"2026-11-13", minutes:20, bucket:"morning", book:"A Quiet Morning (fictional)"}
  ],
  notes: [
    {id:"n1", sessionId:"s1", text:"Making it easy to begin matters more to me than pushing for a big goal."},
    {id:"n2", sessionId:"s3", text:"I want to remove my phone from my reading space and protect my attention."},
    {id:"n3", sessionId:"s5", text:"I noticed I enjoy calm routines more when I prepare the night before."}
  ]
};
