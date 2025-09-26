import pytest
from backend.app import app

@pytest.fixture
def client():
    app.config['TESTING'] = True
    with app.test_client() as c:
        yield c

def test_add_and_get_cart(client):
    # reset session by clearing cart
    client.post('/api/cart/clear')
    # add product id 1
    rv = client.post('/api/cart', json={'id':1,'qty':2})
    assert rv.status_code==200
    data = rv.get_json()
    assert '1' in data
    assert data['1']['qty']==2
    # get cart
    rv = client.get('/api/cart')
    data = rv.get_json()
    assert '1' in data

def test_delete_cart_item(client):
    client.post('/api/cart/clear')
    client.post('/api/cart', json={'id':1,'qty':1})
    rv = client.delete('/api/cart', json={'id':1})
    assert rv.status_code==200
    data = rv.get_json()
    assert '1' not in data
