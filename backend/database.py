import os
from dotenv import load_dotenv
import psycopg2
from psycopg2.extras import RealDictCursor
from contextlib import contextmanager

# Carga las variables de entorno (si existe .env)
load_dotenv()

# Configuración de conexión (con valores por defecto para tu entorno)
# Configuración de conexión (con valores por defecto para tu entorno local)
DB_CONFIG = {
    "host": os.getenv("DB_HOST", "localhost"),
    "port": os.getenv("DB_PORT", "5432"),
    "database": os.getenv("DB_NAME", "p11hb_02"),
    "user": os.getenv("DB_USER", "postgres"),
    "password": os.getenv("DB_PASSWORD", "changeme"),
    "sslmode": os.getenv("DB_SSLMODE", "prefer"),
}

@contextmanager
def get_db_cursor(commit=False):
    """
    Context manager que entrega un cursor con RealDictCursor.
    Si commit=True, hace commit automático al salir.
    """
    conn = psycopg2.connect(**DB_CONFIG)
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            yield cur
            if commit:
                conn.commit()
    finally:
        conn.close()

def execute_query(query, params=None, fetch_one=False, fetch_all=False, commit=True):
    """
    Ejecuta una query SQL con parámetros posicionales (%s) para prevenir inyección.
    
    Args:
        query (str): SQL con placeholders %s
        params (tuple/list): valores para los placeholders
        fetch_one (bool): retorna una sola fila
        fetch_all (bool): retorna todas las filas
        commit (bool): hace commit (por defecto True)
    
    Returns:
        dict|list|None: resultado de la consulta
    """
    with get_db_cursor(commit=commit) as cur:
        cur.execute(query, params)  # <--- PARAMETRIZADO = SEGURO
        if fetch_one:
            return cur.fetchone()
        if fetch_all:
            return cur.fetchall()
        return None