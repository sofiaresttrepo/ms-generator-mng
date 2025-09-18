import { gql } from 'apollo-boost';

export const GeneratorMngGeneratorListing = (variables) => ({
    query: gql`
            query GeneratorMngGeneratorListing($filterInput:GeneratorMngGeneratorFilterInput ,$paginationInput:GeneratorMngGeneratorPaginationInput,$sortInput:GeneratorMngGeneratorSortInput){
                GeneratorMngGeneratorListing(filterInput:$filterInput,paginationInput:$paginationInput,sortInput:$sortInput){
                    listing{
                       id,name,active,
                    },
                    queryTotalResultCount
                }
            }`,
    variables,
    fetchPolicy: 'network-only',
})

export const GeneratorMngGenerator = (variables) => ({
    query: gql`
            query GeneratorMngGenerator($id: ID!, $organizationId: String!){
                GeneratorMngGenerator(id:$id, organizationId:$organizationId){
                    id,name,description,active,organizationId,
                    metadata{ createdBy, createdAt, updatedBy, updatedAt }
                }
            }`,
    variables,
    fetchPolicy: 'network-only',
})


export const GeneratorMngCreateGenerator = (variables) => ({
    mutation: gql`
            mutation  GeneratorMngCreateGenerator($input: GeneratorMngGeneratorInput!){
                GeneratorMngCreateGenerator(input: $input){
                    id,name,description,active,organizationId,
                    metadata{ createdBy, createdAt, updatedBy, updatedAt }
                }
            }`,
    variables
})

export const GeneratorMngDeleteGenerator = (variables) => ({
    mutation: gql`
            mutation GeneratorMngGeneratorListing($ids: [ID]!){
                GeneratorMngDeleteGenerators(ids: $ids){
                    code,message
                }
            }`,
    variables
})

export const GeneratorMngUpdateGenerator = (variables) => ({
    mutation: gql`
            ,mutation  GeneratorMngUpdateGenerator($id: ID!,$input: GeneratorMngGeneratorInput!, $merge: Boolean!){
                GeneratorMngUpdateGenerator(id:$id, input: $input, merge:$merge ){
                    id,organizationId,name,description,active
                }
            }`,
    variables
})

export const onGeneratorMngGeneratorModified = (variables) => ([
    gql`subscription onGeneratorMngGeneratorModified($id:ID!){
            GeneratorMngGeneratorModified(id:$id){    
                id,organizationId,name,description,active,
                metadata{ createdBy, createdAt, updatedBy, updatedAt }
            }
    }`,
    { variables }
])