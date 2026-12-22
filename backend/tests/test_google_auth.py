import json
import time
import unittest
from unittest.mock import patch, ANY

from fastapi import HTTPException
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.hazmat.primitives import serialization
from jose import jwt
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.routers import auth
from app.db.database import Base
from app.core.security import decode_access_token


class GoogleAuthTests(unittest.TestCase):
    def setUp(self):
        engine = create_engine("sqlite://")
        Base.metadata.create_all(engine)
        self.db = Session(engine)
        self.addCleanup(engine.dispose)
        self.addCleanup(self.db.close)
        self.payload = auth.GoogleLogin(credential="test-token")
        self.claims = {"sub": "123", "email": "person@example.com", "email_verified": True}

    @patch.object(auth, "Request")
    def test_invalid_token(self, request):
        request.return_value.return_value.status = 200
        request.return_value.return_value.data = b"{}"
        with self.assertRaises(HTTPException) as error:
            auth.google_login(self.payload, self.db)
        self.assertEqual(error.exception.status_code, 401)

    @patch.object(auth.id_token, "verify_oauth2_token")
    def test_profile_photo(self, verify):
        photo = "https://lh3.googleusercontent.com/a/example"
        verify.return_value = dict(self.claims, picture=photo)
        token = auth.google_login(self.payload, self.db)
        self.assertEqual(token.user.picture, photo)
        self.db.expunge_all()
        user = self.db.get(auth.models.User, token.user.id)
        self.assertEqual(auth.UserOut.model_validate(auth.me(user)).picture, photo)
        verify.return_value = self.claims
        self.assertIsNone(auth.google_login(self.payload, self.db).user.picture)

    @patch.object(auth.id_token, "verify_oauth2_token")
    def test_create_and_return(self, verify):
        verify.return_value = self.claims
        token = auth.google_login(self.payload, self.db)
        verify.assert_called_once_with("test-token", ANY, audience=auth.settings.GOOGLE_CLIENT_ID,
                                       clock_skew_in_seconds=15)
        self.assertEqual(decode_access_token(token.access_token), token.user.id)
        self.claims["email"] = "changed@example.com"
        self.assertEqual(auth.google_login(self.payload, self.db).user.id, token.user.id)

    @patch.object(auth, "Request")
    def test_signed_token_clock_skew(self, request):
        key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
        public = key.public_key().public_bytes(
            serialization.Encoding.PEM, serialization.PublicFormat.SubjectPublicKeyInfo
        )
        private = key.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8,
                                    serialization.NoEncryption())
        response = request.return_value.return_value
        response.status = 200
        response.data = json.dumps({"test": public.decode()}).encode()
        now = int(time.time())
        claims = dict(self.claims, iss="https://accounts.google.com",
                      aud=auth.settings.GOOGLE_CLIENT_ID, iat=now + 9, exp=now + 3600)

        def login(**changes):
            self.payload.credential = jwt.encode(
                {**claims, **changes}, private, algorithm="RS256", headers={"kid": "test"}
            )
            return auth.google_login(self.payload, self.db)

        self.assertEqual(login().user.email, claims["email"])
        for changes in ({"iat": now + 60}, {"iat": now - 3600, "exp": now - 60}, {"aud": "other"}):
            with self.subTest(changes=changes), self.assertRaises(HTTPException) as error:
                login(**changes)
            self.assertEqual(error.exception.status_code, 401)

    @patch.object(auth.id_token, "verify_oauth2_token")
    def test_unverified(self, verify):
        verify.return_value = dict(self.claims, email_verified=False)
        with self.assertRaises(HTTPException) as error:
            auth.google_login(self.payload, self.db)
        self.assertEqual(error.exception.status_code, 401)

    @patch.object(auth.id_token, "verify_oauth2_token")
    def test_no_automatic_link(self, verify):
        verify.return_value = self.claims
        auth.register(auth.UserCreate(email=self.claims["email"], full_name="Person", password="example123"), self.db)
        with self.assertRaises(HTTPException) as error:
            auth.google_login(self.payload, self.db)
        self.assertEqual(error.exception.status_code, 409)
        self.assertEqual(error.exception.detail["code"], "password_required")
        self.payload.password = "wrong"
        with self.assertRaises(HTTPException) as error:
            auth.google_login(self.payload, self.db)
        self.assertEqual(error.exception.status_code, 401)
        self.payload.password = "example123"
        linked = auth.google_login(self.payload, self.db)
        self.payload.password = None
        self.assertEqual(auth.google_login(self.payload, self.db).user.id, linked.user.id)
