@echo off
cd ai-engine
python -m venv venv
call venv\Scripts\activate
pip install -r requirements.txt
python train_dummy.py
echo AI Engine setup complete!
