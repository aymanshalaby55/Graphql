import express from "express";
import dotenv from "dotenv";
import connectDB from "./database/connection.js";
import cors from "cors";
import { graphqlHTTP } from "express-graphql";
import schema from "./schemas/schema.js";
import { createCompanyLoader, createUserLoader } from "./dataLoader/loaders.js";
dotenv.config();

const app = express();

connectDB();


app.use(cors());

app.use(express.json());

app.use('/graphql' , graphqlHTTP((req,res) =>{
    return {
        schema,
        graphiql:true,
        context:{
            companyLoader: createCompanyLoader(),
            userLoader: createUserLoader()
        }
    }
}))


app.listen(3000);