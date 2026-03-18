**#      Endpoint            Input Needed                        Expected Code        Meaning**
1      POST /students        JSON body                            201                Student created
2      GET /students         Nothing                              200                List returned
3      GET /students/{id}    id = 1                               200                Found
3b     GET /students/{id}    id = 999                             404                Not found
4      PUT /students/{id}    id + JSON body                       200                Updated
5     DELETE /students/{id}  id = 1                               204                Deleted 
                                        
                                        
                                        
                                        
                                        
                                        
                                        **NOTE**
**Update App.jsx accordingly**
