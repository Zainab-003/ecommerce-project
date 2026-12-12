exports.isLoggedIn = (req, res, next) => {
    if (req.session.user) {
        next(); //if user logged in aloow them to access the route
    } else {
        req.flash('error', 'Please log in first.');
        res.redirect('/login'); // redirect to login page if not logged in
    }
};

exports.isAdmin = (req, res, next) => {
    if (req.session.user && req.session.user.role === 'admin') {
        next();
    } else {
        res.status(403).send('Access Denied: Admins Only');
    }
};