import csv
import html
import io
import os
import secrets
import sqlite3
from contextlib import closing
from datetime import date
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

SERVICES = {
    "erp": ("RIGRA ERP", "/erp.html", ("Pedido recebido", "Demonstração marcada")),
    "sites": ("Criação de sites", "/websites.html", ("Pedido recebido", "Projecto fechado")),
    "campanha": ("Campanha de sites", "/campanha.html", ("Candidatura confirmada",)),
}
ESC = html.escape
TOKEN = secrets.token_urlsafe(32)
DATA = Path(os.environ.get("RIGRA_METRICAS_DIR", Path(__file__).with_name("dados")))
PROPERTY = os.environ.get("RIGRA_GA4_PROPERTY_ID", "")

def database():
    DATA.mkdir(parents=True, exist_ok=True)
    db = sqlite3.connect(DATA / "pedidos.sqlite3")
    db.execute("""CREATE TABLE IF NOT EXISTS pedidos (
        id INTEGER PRIMARY KEY, data TEXT NOT NULL, servico TEXT NOT NULL,
        etapa TEXT NOT NULL, quantidade INTEGER NOT NULL CHECK(quantidade > 0)
    )""")
    return db

def analytics(path, days):
    if not PROPERTY:
        return None
    from google.analytics.data_v1beta import BetaAnalyticsDataClient
    from google.analytics.data_v1beta.types import (
        DateRange, Dimension, Filter, FilterExpression, Metric, RunReportRequest,
    )
    client = BetaAnalyticsDataClient()
    page = FilterExpression(filter=Filter(field_name="pagePath",
        string_filter=Filter.StringFilter(value=path, match_type="EXACT")))

    def report(metrics, dimensions=(), extra=None):
        expression = page
        if extra:
            expression = FilterExpression(and_group={"expressions": [page, extra]})
        return client.run_report(RunReportRequest(
            property=f"properties/{PROPERTY}",
            date_ranges=[DateRange(start_date=f"{days-1}daysAgo", end_date="today")],
            dimensions=[Dimension(name=name) for name in dimensions],
            metrics=[Metric(name=name) for name in metrics],
            dimension_filter=expression,
            order_bys=[{"metric": {"metric_name": metrics[0]}, "desc": True}],
            limit=15,
        )).rows

    def total(metrics, extra=None):
        rows = report(metrics, extra=extra)
        return [int(value.value) for value in rows[0].metric_values] if rows else [0] * len(metrics)

    clicks = FilterExpression(filter=Filter(field_name="eventName",
        string_filter=Filter.StringFilter(value="whatsapp_click", match_type="EXACT")))
    return (total(["screenPageViews", "activeUsers"]), total(["eventCount"], clicks)[0],
            [(row.dimension_values[0].value, row.metric_values[0].value)
             for row in report(["sessions"], ["sessionSourceMedium"])])

STYLE = """<style>
*{box-sizing:border-box}body{margin:0;background:#101014;color:#f5f4f5;font:16px system-ui,sans-serif}
main{width:min(1020px,92%);margin:3rem auto}h1{font-size:clamp(2rem,6vw,3.3rem);margin:.3rem 0 1rem}
h2{margin-top:0}p{color:#e2cfd5}nav{display:flex;flex-wrap:wrap;gap:.5rem;margin:1.2rem 0}
a,button{color:inherit}.tab,button{display:inline-block;border:1px solid #69545e;border-radius:.6rem;padding:.65rem .9rem;text-decoration:none}
button,[aria-current]{background:#be1835;border-color:#be1835;font-weight:700}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(215px,1fr));gap:.8rem}
.card,section{background:#1c181e;border:1px solid #3a323a;border-radius:1rem;padding:1.2rem;margin-bottom:1rem}
.card strong{display:block;font-size:2rem;margin-top:.35rem}
form{display:flex;flex-wrap:wrap;align-items:end;gap:.75rem}label{display:grid;gap:.3rem}
input,select,button{font:inherit}input,select{background:#151216;color:white;border:1px solid #77646e;border-radius:.5rem;padding:.55rem}
table{width:100%;border-collapse:collapse;text-align:left}td,th{padding:.55rem;border-bottom:1px solid #443640}
.notice{border-left:4px solid #ff8a97;padding-left:.75rem}
</style>"""

def dashboard(service, days):
    title, path, stages = SERVICES[service]
    links = "".join(f'<a class="tab" href="/?servico={key}&amp;dias={days}"'
                    f'{" aria-current=true" if key == service else ""}>{name}</a>'
                    for key, (name, _, _) in SERVICES.items())
    periods = "".join(f'<a class="tab" href="/?servico={service}&amp;dias={n}"'
                      f'{" aria-current=true" if n == days else ""}>{n} dias</a>'
                      for n in (7, 30, 90))
    notice = ""
    try:
        data = analytics(path, days)
    except Exception as error:
        data = None
        notice = f'Ligação ao Google Analytics indisponível ({ESC(type(error).__name__)}).'
    if data is None:
        notice = notice or 'Google Analytics por configurar. Os registos confirmados já estão disponíveis.'
        metrics = [("Visualizações", "—"), ("Utilizadores activos", "—"), ("Cliques no WhatsApp", "—")]
        sources = ""
    else:
        (views, users), clicks, origins = data
        metrics = [("Visualizações", views), ("Utilizadores activos", users), ("Cliques no WhatsApp", clicks)]
        source_rows = "".join(f"<tr><td>{ESC(source)}</td><td>{ESC(count)}</td></tr>" for source, count in origins)
        sources = f'<section><h2>Origem das sessões</h2><table><tr><th>Origem / meio</th><th>Sessões</th></tr>{source_rows}</table></section>'
    with closing(database()) as db:
        rows = db.execute(
            "SELECT data, etapa, quantidade FROM pedidos WHERE servico=? AND data BETWEEN date('now','localtime',?) AND date('now','localtime') ORDER BY data DESC, id DESC",
            (service, f"-{days-1} days"),
        ).fetchall()
    metrics.extend((stage, sum(quantity for _, label, quantity in rows if label == stage)) for stage in stages)
    cards = "".join(f'<div class="card">{ESC(label)}<strong>{value}</strong></div>' for label, value in metrics)
    entries = "".join(f"<tr><td>{day}</td><td>{ESC(stage)}</td><td>{qty}</td></tr>" for day, stage, qty in rows)
    options = "".join(f"<option>{ESC(stage)}</option>" for stage in stages)
    alert = f'<p class="notice">{notice}</p>' if notice else ""
    return f"""<!doctype html><html lang="pt-MZ"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Métricas | RIGRA</title>{STYLE}
<main><p>RIGRA · Painel privado neste computador</p><h1>{ESC(title)}</h1>
<nav aria-label="Serviços">{links}</nav><nav aria-label="Período">{periods}</nav>
{alert}<div class="grid">{cards}</div>{sources}
<section><h2>Registar actividade confirmada</h2>
<form method="post" action="/registar">
<input type="hidden" name="token" value="{TOKEN}"><input type="hidden" name="servico" value="{service}">
<input type="hidden" name="dias" value="{days}">
<label>Data<input type="date" name="data" value="{date.today()}" max="{date.today()}" required></label>
<label>Etapa<select name="etapa">{options}</select></label>
<label>Quantidade<input type="number" name="quantidade" value="1" min="1" max="1000" required></label>
<button>Guardar</button></form></section>
<section><h2>Registos no período</h2><table><tr><th>Data</th><th>Etapa</th><th>Quantidade</th></tr>{entries}</table>
<p><a href="/exportar?servico={service}">Exportar histórico do serviço em CSV</a></p></section></main></html>"""

class Handler(BaseHTTPRequestHandler):
    def local_host(self):
        return self.headers.get("Host") in ("127.0.0.1:8765", "localhost:8765")

    def reply(self, body, content_type="text/html; charset=utf-8"):
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Frame-Options", "DENY")
        self.end_headers()
        self.wfile.write(body.encode("utf-8"))

    def do_GET(self):
        if not self.local_host():
            return self.send_error(403)
        url = urlsplit(self.path)
        query = parse_qs(url.query)
        service = query.get("servico", ["erp"])[0]
        days = query.get("dias", ["7"])[0]
        if service not in SERVICES or days not in ("7", "30", "90"):
            return self.send_error(400)
        if url.path == "/":
            return self.reply(dashboard(service, int(days)))
        if url.path == "/exportar":
            with closing(database()) as db:
                rows = db.execute("SELECT data, etapa, quantidade FROM pedidos WHERE servico=? ORDER BY data DESC, id DESC", (service,)).fetchall()
            output = io.StringIO()
            writer = csv.writer(output)
            writer.writerow(["Data", "Etapa", "Quantidade"])
            writer.writerows(rows)
            return self.reply(output.getvalue(), "text/csv; charset=utf-8")
        self.send_error(404)

    def do_POST(self):
        if not self.local_host() or self.path != "/registar":
            return self.send_error(403)
        try:
            length = int(self.headers.get("Content-Length", 0))
            if not 0 < length <= 4096:
                raise ValueError
            fields = parse_qs(self.rfile.read(length).decode("utf-8"))
            get = lambda key: fields[key][0]
            if not secrets.compare_digest(get("token").encode(), TOKEN.encode()):
                return self.send_error(403)
            service, days, stage = get("servico"), get("dias"), get("etapa")
            day, quantity = date.fromisoformat(get("data")), int(get("quantidade"))
            if stage not in SERVICES[service][2] or days not in ("7", "30", "90"):
                raise ValueError
            if day > date.today() or not 1 <= quantity <= 1000:
                raise ValueError
        except (ValueError, KeyError):
            return self.send_error(400)
        with closing(database()) as db, db:
            db.execute("INSERT INTO pedidos(data,servico,etapa,quantidade) VALUES (?,?,?,?)",
                       (day.isoformat(), service, stage, quantity))
        self.send_response(303)
        self.send_header("Location", f"/?servico={service}&dias={days}")
        self.end_headers()

if __name__ == "__main__":
    print("Painel RIGRA disponível em http://127.0.0.1:8765", flush=True)
    ThreadingHTTPServer(("127.0.0.1", 8765), Handler).serve_forever()
