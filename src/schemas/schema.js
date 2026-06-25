import { GraphQLSchema, GraphQLObjectType, GraphQLString, GraphQLFloat, GraphQLList, GraphQLID, GraphQLError, GraphQLNonNull } from "graphql";
import { User, Company } from "../database/models.js";

const companyType = new GraphQLObjectType({
    name: "company",
    fields: () => ({
        id: { type: GraphQLID },
        name: { type: GraphQLString },
        address: { type: GraphQLString },
        users: {
            type: new GraphQLList(userType),
            resolve: async (parent, args, context) => {
                if (!parent.users || parent.users.length === 0) {
                    return [];
                }
                const loaded = await context.userLoader.loadMany(parent.users);
                return loaded.filter(Boolean);
            }
        }
    })
});

const userType = new GraphQLObjectType({
    name: "user",
    fields: () => ({
        id: { type: GraphQLID },
        name: { type: GraphQLString },
        email: { type: GraphQLString },
        age: { type: GraphQLFloat },
        companies: {
            type: new GraphQLList(companyType),
            resolve: async (parent, args, context) => {
                if (!parent.companies || parent.companies.length === 0) {
                    return [];
                }
                const loaded = await context.companyLoader.loadMany(parent.companies);
                return loaded.filter(Boolean);
            }
        }
    })
});

const schema = new GraphQLSchema({
    query: new GraphQLObjectType({
        name: "query_test",
        fields: {
            users: {
                type: new GraphQLList(userType),
                resolve: async () => {
                    return await User.find();
                }
            },
            user: {
                type: userType,
                args: { id: { type: new GraphQLNonNull(GraphQLID) } },
                resolve: async (parent, args) => {
                    const user = await User.findById(args.id);
                    if (!user) {
                        throw new GraphQLError("User not found");
                    }
                    return user;
                }
            },
            companies: {
                type: new GraphQLList(companyType),
                resolve: async () => {
                    return await Company.find();
                }
            },
            company: {
                type: companyType,
                args: { id: { type: new GraphQLNonNull(GraphQLID) } },
                resolve: async (parent, args) => {
                    const company = await Company.findById(args.id);
                    if (!company) {
                        throw new GraphQLError("Company not found");
                    }
                    return company;
                }
            }
        }
    }),
    mutation: new GraphQLObjectType({
        name: "mutation_test",
        fields: {
            createUser: {
                type: userType,
                args: {
                    name: { type: new GraphQLNonNull(GraphQLString) },
                    email: { type: GraphQLString },
                    age: { type: GraphQLFloat },
                    companies: { type: new GraphQLList(GraphQLID) }
                },
                resolve: async (parent, args) => {
                    const companyIds = args.companies || [];
                    if (companyIds.length > 0) {
                        const found = await Company.find({ _id: { $in: companyIds } });
                        if (found.length !== companyIds.length) {
                            throw new GraphQLError("One or more companies not found");
                        }
                    }
                    const user = await User.create({
                        name: args.name,
                        email: args.email,
                        age: args.age,
                        companies: companyIds
                    });
                    if (companyIds.length > 0) {
                        await Company.updateMany(
                            { _id: { $in: companyIds } },
                            { $addToSet: { users: user._id } }
                        );
                    }
                    return user;
                }
            },
            updateUser: {
                type: userType,
                args: {
                    id: { type: new GraphQLNonNull(GraphQLID) },
                    name: { type: GraphQLString },
                    email: { type: GraphQLString },
                    age: { type: GraphQLFloat },
                    companies: { type: new GraphQLList(GraphQLID) }
                },
                resolve: async (parent, args) => {
                    const user = await User.findById(args.id);
                    if (!user) {
                        throw new GraphQLError("User not found");
                    }

                    if (args.name !== undefined) user.name = args.name;
                    if (args.email !== undefined) user.email = args.email;
                    if (args.age !== undefined) user.age = args.age;

                    if (args.companies !== undefined) {
                        const newCompanyIds = args.companies || [];
                        if (newCompanyIds.length > 0) {
                            const found = await Company.find({ _id: { $in: newCompanyIds } });
                            if (found.length !== newCompanyIds.length) {
                                throw new GraphQLError("One or more companies not found");
                            }
                        }
                        const previousCompanyIds = user.companies.map(id => id.toString());

                        await Company.updateMany(
                            { _id: { $in: previousCompanyIds } },
                            { $pull: { users: user._id } }
                        );
                        await Company.updateMany(
                            { _id: { $in: newCompanyIds } },
                            { $addToSet: { users: user._id } }
                        );
                        user.companies = newCompanyIds;
                    }

                    await user.save();
                    return user;
                }
            },
            deleteUser: {
                type: userType,
                args: { id: { type: new GraphQLNonNull(GraphQLID) } },
                resolve: async (parent, args) => {
                    const user = await User.findById(args.id);
                    if (!user) {
                        throw new GraphQLError("User not found");
                    }
                    await Company.updateMany(
                        { _id: { $in: user.companies } },
                        { $pull: { users: user._id } }
                    );
                    await user.deleteOne();
                    return user;
                }
            },
            createCompany: {
                type: companyType,
                args: {
                    name: { type: new GraphQLNonNull(GraphQLString) },
                    address: { type: GraphQLString },
                    users: { type: new GraphQLList(GraphQLID) }
                },
                resolve: async (parent, args) => {
                    const userIds = args.users || [];
                    if (userIds.length > 0) {
                        const found = await User.find({ _id: { $in: userIds } });
                        if (found.length !== userIds.length) {
                            throw new GraphQLError("One or more users not found");
                        }
                    }
                    const company = await Company.create({
                        name: args.name,
                        address: args.address,
                        users: userIds
                    });
                    if (userIds.length > 0) {
                        await User.updateMany(
                            { _id: { $in: userIds } },
                            { $addToSet: { companies: company._id } }
                        );
                    }
                    return company;
                }
            },
            updateCompany: {
                type: companyType,
                args: {
                    id: { type: new GraphQLNonNull(GraphQLID) },
                    name: { type: GraphQLString },
                    address: { type: GraphQLString },
                    users: { type: new GraphQLList(GraphQLID) }
                },
                resolve: async (parent, args) => {
                    const company = await Company.findById(args.id);
                    if (!company) {
                        throw new GraphQLError("Company not found");
                    }

                    if (args.name !== undefined) company.name = args.name;
                    if (args.address !== undefined) company.address = args.address;

                    if (args.users !== undefined) {
                        const newUserIds = args.users || [];
                        if (newUserIds.length > 0) {
                            const found = await User.find({ _id: { $in: newUserIds } });
                            if (found.length !== newUserIds.length) {
                                throw new GraphQLError("One or more users not found");
                            }
                        }
                        const previousUserIds = company.users.map(id => id.toString());

                        await User.updateMany(
                            { _id: { $in: previousUserIds } },
                            { $pull: { companies: company._id } }
                        );
                        await User.updateMany(
                            { _id: { $in: newUserIds } },
                            { $addToSet: { companies: company._id } }
                        );
                        company.users = newUserIds;
                    }

                    await company.save();
                    return company;
                }
            },
            deleteCompany: {
                type: companyType,
                args: { id: { type: new GraphQLNonNull(GraphQLID) } },
                resolve: async (parent, args) => {
                    const company = await Company.findById(args.id);
                    if (!company) {
                        throw new GraphQLError("Company not found");
                    }
                    await User.updateMany(
                        { _id: { $in: company.users } },
                        { $pull: { companies: company._id } }
                    );
                    await company.deleteOne();
                    return company;
                }
            }
        }
    })
});

export default schema;
