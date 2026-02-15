#!/bin/bash
# Start the backend
source venv/bin/activate
uvicorn backend.main:app --reload --port 8000 &
# Start the frontend (in the same or new terminal)
cd frontend
npm run dev

