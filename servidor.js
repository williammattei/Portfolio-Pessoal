let colors = require("colors");
let http = require("http");
let express = require("express");
let bodyParser = require("body-parser");
let mongodb = require("mongodb");

let app = express();

app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());
app.set('view engine', 'ejs');
app.set('views', './views');


let usuarios = [];

// Banco de dados (LAB 10)
let client = new mongodb.MongoClient("mongodb://127.0.0.1:27017");
let banco = client.db("lab10");
let dbUsuarios = banco.collection("usuarios");
let dbCarros = banco.collection("carros");

///////////////////////////////////////////////

app.get("/", function (req, res) {
    res.redirect("/projects.html");
});


app.use(express.static("./public"));

///////////////////////////////////////////////

app.get("/cadastra", function (req, res) {
    res.sendFile(__dirname + "/public/cadastro.html");
});


app.post("/cadastra", function (req, res) {
    let nome = (req.body.nome || "").trim();
    let sobrenome = (req.body.sobrenome || "").trim();
    let email = (req.body.email || "").trim().toLowerCase();
    let senha = req.body.senha || "";

    console.log(nome, sobrenome, email, senha);

    if (nome == "" || email == "" || senha == "") {
        res.render("resposta.ejs", {
            titulo: "Erro no cadastro",
            mensagem: "Preencha nome, e-mail e senha.",
            sucesso: false,
            link: "/cadastra",
            texto_link: "Voltar ao cadastro"
        });
        return;
    }

    let existe = usuarios.find(function (u) {
        return u.email == email;
    });

    if (existe) {
        res.render("resposta.ejs", {
            titulo: "Erro no cadastro",
            mensagem: "Já existe um usuário cadastrado com esse e-mail.",
            sucesso: false,
            link: "/cadastra",
            texto_link: "Voltar ao cadastro"
        });
        return;
    }

    usuarios.push({ nome: nome, sobrenome: sobrenome, email: email, senha: senha });

    res.render("resposta.ejs", {
        titulo: "Cadastro realizado",
        mensagem: "Usuário " + (nome + " " + sobrenome).trim() + " cadastrado com sucesso!",
        sucesso: true,
        link: "/login",
        texto_link: "Ir para o login"
    });
});

///////////////////////////////////////////////

app.get("/login", function (req, res) {
    res.sendFile(__dirname + "/public/login.html");
});

app.post("/login", function (req, res) {
    let email = (req.body.email || "").trim().toLowerCase();
    let senha = req.body.senha || "";

    console.log(email, senha);

    let usuario = usuarios.find(function (u) {
        return u.email == email && u.senha == senha;
    });

    if (usuario) {
        res.render("resposta.ejs", {
            titulo: "Login realizado",
            mensagem: "Bem-vindo, " + (usuario.nome + " " + usuario.sobrenome).trim() + "! Login realizado com sucesso.",
            sucesso: true,
            link: "/projects.html",
            texto_link: "Ir para os projetos"
        });
    } else {
        res.render("resposta.ejs", {
            titulo: "Falha no login",
            mensagem: "E-mail ou senha incorretos.",
            sucesso: false,
            link: "/login",
            texto_link: "Tentar novamente"
        });
    }
});

// LAB 10 - USUÁRIOS (banco)

app.get("/usuarios/cadastro", function (req, res) {
    res.sendFile(__dirname + "/public/cadastro_usuario.html");
});

// CREATE
app.post("/usuarios/cadastro", async function (req, res) {
    await dbUsuarios.insertOne({ nome: req.body.nome, login: req.body.login, senha: req.body.senha });

    res.render("resposta.ejs", {
        titulo: "Cadastro realizado",
        mensagem: "Usuário " + req.body.nome + " cadastrado com sucesso!",
        sucesso: true,
        link: "/usuarios/login",
        texto_link: "Ir para o login"
    });
});

app.get("/usuarios/login", function (req, res) {
    res.sendFile(__dirname + "/public/login_usuario.html");
});

// READ
app.post("/usuarios/login", async function (req, res) {
    let usuario = await dbUsuarios.findOne({ login: req.body.login, senha: req.body.senha });

    if (usuario) {
        res.render("resposta.ejs", {
            titulo: "Login realizado",
            mensagem: "Bem-vindo, " + usuario.nome + "!",
            sucesso: true,
            link: "/carros/gerencia",
            texto_link: "Ir para a gerência dos carros"
        });
    } else {
        res.render("resposta.ejs", {
            titulo: "Falha no login",
            mensagem: "Login ou senha incorretos.",
            sucesso: false,
            link: "/usuarios/login",
            texto_link: "Tentar novamente"
        });
    }
});


// LAB 10 - CARROS (banco)


app.get("/carros", async function (req, res) {
    let carros = await dbCarros.find().toArray();
    res.render("carros.ejs", { carros: carros, gerencia: false });
});

app.get("/carros/gerencia", async function (req, res) {
    let carros = await dbCarros.find().toArray();
    res.render("carros.ejs", { carros: carros, gerencia: true });
});

app.post("/carros/novo", async function (req, res) {
    await dbCarros.insertOne({
        marca: req.body.marca,
        modelo: req.body.modelo,
        ano: Number(req.body.ano),
        qtde_disponivel: Number(req.body.qtde_disponivel)
    });
    res.redirect("/carros/gerencia");
});

app.post("/carros/atualizar", async function (req, res) {
    await dbCarros.updateOne(
        { _id: new mongodb.ObjectId(req.body.id) },
        { $set: {
            marca: req.body.marca,
            modelo: req.body.modelo,
            ano: Number(req.body.ano),
            qtde_disponivel: Number(req.body.qtde_disponivel)
        } }
    );
    res.redirect("/carros/gerencia");
});


app.post("/carros/vender", async function (req, res) {
    await dbCarros.updateOne(
        { _id: new mongodb.ObjectId(req.body.id), qtde_disponivel: { $gt: 0 } },
        { $inc: { qtde_disponivel: -1 } }
    );
    res.redirect("/carros/gerencia");
});

// DELETE
app.post("/carros/remover", async function (req, res) {
    await dbCarros.deleteOne({ _id: new mongodb.ObjectId(req.body.id) });
    res.redirect("/carros/gerencia");
});

///////////////////////////////////////////////

let server = http.createServer(app);
server.listen(80, "0.0.0.0");

console.log("Servidor rodando na porta 80 ...".rainbow);