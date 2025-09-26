from flask import Flask, jsonify, request, session, send_file, render_template
from flask_cors import CORS
import json
import os
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from io import BytesIO

app = Flask(__name__, static_folder='..', template_folder='templates')
CORS(app)
app.secret_key = os.environ.get('SECRET_KEY','dev-secret')
DATA_FILE = os.path.join(os.path.dirname(__file__), 'products.json')

# util
def load_products():
    with open(DATA_FILE,'r',encoding='utf-8') as f:
        return json.load(f)

def save_products(data):
    with open(DATA_FILE,'w',encoding='utf-8') as f:
        json.dump(data,f,ensure_ascii=False,indent=2)

# Public catalog
@app.route('/api/products', methods=['GET'])
def products_list():
    return jsonify(load_products())

# Admin CRUD (simple, no auth) - create
@app.route('/api/products', methods=['POST'])
def products_create():
    data = load_products()
    payload = request.json
    payload['id'] = max([p['id'] for p in data]+[0]) + 1
    data.append(payload)
    save_products(data)
    return jsonify(payload), 201

# update
@app.route('/api/products/<int:pid>', methods=['PUT'])
def products_update(pid):
    data = load_products()
    payload = request.json
    for i,p in enumerate(data):
        if p['id']==pid:
            data[i].update(payload)
            save_products(data)
            return jsonify(data[i])
    return jsonify({'error':'not found'}),404

# delete
@app.route('/api/products/<int:pid>', methods=['DELETE'])
def products_delete(pid):
    data = load_products()
    data = [p for p in data if p['id']!=pid]
    save_products(data)
    return '',204

# Cart endpoints
@app.route('/api/cart', methods=['GET','POST','DELETE'])
def cart_handler():
    if 'cart' not in session:
        session['cart'] = {}
    cart = session['cart']
    if request.method=='GET':
        return jsonify(cart)
    data = request.json or {}
    if request.method=='POST':
        pid = int(data.get('id'))
        qty = int(data.get('qty',1))
        products = load_products()
        prod = next((p for p in products if p['id']==pid), None)
        if not prod:
            return jsonify({'error':'product not found'}),404
        item = cart.get(str(pid), {'id':pid,'name':prod['name'],'price':prod['price'],'qty':0})
        item['qty'] = item.get('qty',0) + qty
        cart[str(pid)] = item
        session['cart'] = cart
        return jsonify(cart)
    if request.method=='DELETE':
        pid = str(int(data.get('id')))
        if pid in cart:
            del cart[pid]
            session['cart'] = cart
        return jsonify(cart)

# clear cart
@app.route('/api/cart/clear', methods=['POST'])
def cart_clear():
    session['cart'] = {}
    return jsonify({})

# Mock checkout and invoice generation
@app.route('/api/checkout', methods=['POST'])
def checkout():
    payload = request.json or {}
    cart = session.get('cart',{})
    if not cart:
        return jsonify({'error':'cart empty'}),400
    # create invoice PDF
    buffer = BytesIO()
    c = canvas.Canvas(buffer, pagesize=A4)
    c.setFont('Helvetica-Bold',16)
    c.drawString(40,800,'Invoice KopiLokal')
    c.setFont('Helvetica',12)
    c.drawString(40,780,f"Nama: {payload.get('name','-')}")
    c.drawString(40,760,f"Alamat: {payload.get('address','-')}")
    y = 730
    total=0
    for k,v in cart.items():
        line = f"{v['name']} x{v['qty']} - Rp {v['price']*v['qty']:,}"
        c.drawString(40,y,line)
        y -=20
        total += v['price']*v['qty']
    c.drawString(40,y-10,f"Total: Rp {total:,}")
    c.showPage()
    c.save()
    buffer.seek(0)
    # clear cart
    session['cart'] = {}
    return send_file(buffer, mimetype='application/pdf', as_attachment=True, download_name='invoice.pdf')

# Simple admin UI could be added. For now backend only.

if __name__=='__main__':
    app.run(debug=True)
