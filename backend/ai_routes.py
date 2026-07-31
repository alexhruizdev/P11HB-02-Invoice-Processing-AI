from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from services import ai_service as ai

router = APIRouter()

class ChatRequest(BaseModel):
    question: str
    invoice_id: Optional[int] = None
    sales_invoice_id: Optional[int] = None
    supplier_id: Optional[int] = None  # Reservado para futuro

@router.post("/chat")
def chat(request: ChatRequest):
    if not request.question or request.question.strip() == "":
        raise HTTPException(status_code=400, detail="La pregunta no puede estar vacía")

    if request.invoice_id:
        response = ai.chat_invoice(request.question, request.invoice_id)
        return {
            "question": request.question,
            "response": response,
            "mode": "invoice_ap",
            "invoice_id": request.invoice_id
        }
    elif request.sales_invoice_id:
        response = ai.chat_sales_invoice(request.question, request.sales_invoice_id)
        return {
            "question": request.question,
            "response": response,
            "mode": "invoice_ar",
            "invoice_id": request.sales_invoice_id
        }
    else:
        response = ai.chat_global(request.question)
        return {
            "question": request.question,
            "response": response,
            "mode": "global"
        }