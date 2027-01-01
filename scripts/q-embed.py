"""Offline CPU screening only. Supply pinned files in .local. Run q-library.mjs first."""
import json, sqlite3, sys, hashlib, time
from pathlib import Path
import numpy as np

root = Path(".local")
out = root / "q"
lib = json.loads((out / "km.json").read_text(encoding="utf8"))
cases = json.loads((out / "evaluation.json").read_text(encoding="utf8"))
subjects = lib["subjects"]
prefix = "Instruct: Retrieve a Thai passage answering the user's question about everyday decisions.\nQuery: "

def embed(name, rows):
    if name == "q4":
        import subprocess, secrets, urllib.request, socket
        with socket.socket() as sock:
            sock.bind(("127.0.0.1",0))
            port=str(sock.getsockname()[1])
        url="http://127.0.0.1:"+port
        key=secrets.token_hex(24)
        headers={"Authorization":"Bearer "+key,"Content-Type":"application/json"}
        assert hashlib.sha256((root/"q4.gguf").read_bytes()).hexdigest()=="2b0cf8f17b4c723c27303015383c27ec4bf2d8314bb677d05e920dd70bb0f16b"
        proc=subprocess.Popen([str(root/"cpu"/"llama-server.exe"),"-m",str(root/"q4.gguf"),"--host","127.0.0.1","--port",port,"--embedding","--pooling","last","--api-key",key,"-ngl","0","-c","2048","-ub","1024","-b","1024","-t","3","-tb","3","--no-webui"],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,creationflags=getattr(subprocess,"CREATE_NO_WINDOW",0))
        try:
            for _ in range(100):
                if proc.poll() is not None: raise RuntimeError("cpu server failed "+str(proc.returncode))
                try:
                    with urllib.request.urlopen(urllib.request.Request(url+"/health",headers=headers),timeout=2) as response:
                        if response.status==200: break
                except OSError: time.sleep(.6)
            else: raise TimeoutError()
            for i in range(0,len(rows),6):
                req=urllib.request.Request(url+"/v1/embeddings",json.dumps({"input":rows[i:i+6],"model":"local"}).encode(),headers=headers)
                with urllib.request.urlopen(req,timeout=180) as res:
                    data=json.load(res)["data"]
                    assert len(data)==len(rows[i:i+6])
                    yield from [x["embedding"] for x in sorted(data,key=lambda x:x["index"])]
        finally:
            if proc.poll() is None: proc.terminate()
            proc.wait(timeout=20)
        return
    import onnxruntime as ort
    from tokenizers import Tokenizer
    tok = Tokenizer.from_file(str(root / (name+".json")))
    assert tok.padding is None
    opts = ort.SessionOptions()
    opts.intra_op_num_threads = 3
    model = ort.InferenceSession(str(root / (name+".onnx")),opts,providers=["CPUExecutionProvider"])
    for i in range(0,len(rows),8):
        ids = [x.ids for x in tok.encode_batch(rows[i:i+8])]
        n = max(map(len,ids))
        x = np.zeros((len(ids),n),dtype="int64")
        mask = np.zeros_like(x)
        for j, seq in enumerate(ids):
            x[j,:len(seq)] = seq
            mask[j,:len(seq)] = 1
        data = dict(input_ids=x,attention_mask=mask)
        if name=="q06":
            data["position_ids"] = np.tile(np.arange(n,dtype="int64"),(len(ids),1))
            for p in model.get_inputs()[3:]:
                data[p.name]=np.empty((len(ids),8,0,128),dtype="float32")
        result = model.run(["sentence_embedding" if name=="gte" else "last_hidden_state"],data)[0]
        if name=="q06":
            result = result[np.arange(len(ids)),mask.sum(axis=1)-1]
        elif name=="bge":
            result = result[:,0]
        yield from result

def run(name):
    t=time.time()
    rows=[x["text"] for x in subjects]+[(prefix if name.startswith("q") else "")+x["q"] for x in cases]
    vect=np.array(list(embed(name,rows)),dtype="<f4")
    vect/=np.linalg.norm(vect,axis=1,keepdims=True)
    assert vect.shape[0]==len(rows) and np.isfinite(vect).all()
    db=sqlite3.connect(out / "subjects.sqlite")
    db.execute("CREATE TABLE IF NOT EXISTS embeddings(model TEXT, edition TEXT, id TEXT, text TEXT, vector BLOB, PRIMARY KEY(model,id))")
    with db:
        db.execute("DELETE FROM embeddings WHERE model=?",(name,))
        db.executemany("INSERT INTO embeddings VALUES (?,?,?,?,?)", [(name,lib["edition"],s["id"],s["text"],v.tobytes()) for s,v in zip(subjects,vect)])
    docs=db.execute("SELECT id,vector FROM embeddings WHERE model=? ORDER BY id",(name,)).fetchall()
    db.close()
    scores=vect[len(subjects):] @ np.stack([np.frombuffer(v,dtype="<f4") for _,v in docs]).T
    ranked=[[docs[j][0] for j in row] for row in np.argsort(-scores,axis=1)]
    print(name,vect.shape,"top1,5",*[sum(c["id"] in r[:n] for c,r in zip(cases,ranked)) for n in [1,5]],len(cases),round(time.time()-t,2),flush=True)
    (out/(name+".ranks.json")).write_text(json.dumps([r[:5] for r in ranked]),encoding="utf8")

for name in sys.argv[1:]:
    run(name)
