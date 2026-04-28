import mysql.connector

def get_db_connection():

    connection = mysql.connector.connect(
        host="localhost",
        user="root",
        password="pn*7MrCaiCls",
        database="resume_analyzer"
    )

    return connection