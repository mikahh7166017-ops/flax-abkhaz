rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isSignedIn() {
      return request.auth != null;
    }
    function isAdmin() {
      return isSignedIn() && request.auth.token.email == 'mika.hh@mail.ru';
    }
    function isCosmetologist() {
      return isSignedIn() && request.auth.token.email.matches('.*@flax\\.ad$');
    }

    match /users/{userId} {
      allow read, write: if isSignedIn() && (request.auth.uid == userId || isAdmin());
    }

    match /orders/{orderId} {
      allow create: if true;
      allow read: if isAdmin() || isCosmetologist() ||
        (isSignedIn() && (resource.data.userId == request.auth.uid || resource.data.email == request.auth.token.email));
      allow update, delete: if isAdmin() || isCosmetologist();
    }
  }
}
